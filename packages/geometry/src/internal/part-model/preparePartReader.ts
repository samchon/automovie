import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieMesh,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePartFrame,
  IAutoMoviePartPose,
  IAutoMoviePartPoseRequest,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieRigJointBall,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartPoseReader } from "../../model/IAutoMovieGeometryPartPoseReader";
import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import { prepareRepeatCoupling } from "../articulated-rig/prepareRepeatCoupling";
import { familyFinding } from "../family/familyFinding";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { modelResult } from "../model-runtime/modelResult";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { multiply } from "../rotation/quaternion/multiply";
import { normalize } from "../rotation/quaternion/normalize";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { add, dot, scale } from "../vectors/vector3";
import type { IPartBall } from "./IPartBall";
import { prepareFormedSolids } from "./prepareFormedSolids";
import { preparePartBall } from "./preparePartBall";
import { preparePartWebMesh } from "./preparePartWebMesh";
import { setOwnProperty } from "./setOwnProperty";
import { transformToPartFrame } from "./transformToPartFrame";

/**
 * Prepare a pure-geometry pose, solid and drive-inertia reader over a compiled part-model.
 *
 * Validates that every requested port and control exists at preparation time. Each pose
 * evaluation lazily computes only ancestor link transforms of requested ports so unrelated
 * kinematic branches incur zero traversal work.
 *
 * A hinge or a slide has one coordinate, counted from its home. A ball has its swings `x` and
 * `y` and its `twist`, counted from the compiled layout, and rests where each freedom states.
 * Values beyond a stop are posed as asked and reported.
 */
export function preparePartReader(
  compiled: IAutoMovieGeometryPartCompiled,
  request: IAutoMoviePartPoseRequest,
): IAutoMovieResult<
  IAutoMovieGeometryPartPoseReader,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieGeometryPartPoseReader | null
> {
  const issues: ModelIssues = new ModelIssues();
  const requestedPorts: string[] = [];
  const seenPorts: Set<string> = new Set();
  for (const [index, name] of request.ports.entries()) {
    if (seenPorts.has(name)) continue;
    seenPorts.add(name);
    if (!Object.hasOwn(compiled.ports, name)) {
      issues.tell(
        "model.prepare",
        "reference",
        ["ports", index],
        `Unknown public port "${name}" on model "${compiled.id}".`,
        name,
      );
      continue;
    }
    requestedPorts.push(name);
  }

  const requestedControls: string[] = [];
  const seenControls: Set<string> = new Set();
  for (const [index, name] of request.controls.entries()) {
    if (seenControls.has(name)) continue;
    seenControls.add(name);
    if (!Object.hasOwn(compiled.controls, name)) {
      issues.tell(
        "model.prepare",
        "reference",
        ["controls", index],
        `Unknown public control "${name}" on model "${compiled.id}".`,
        name,
      );
      continue;
    }
    requestedControls.push(name);
  }

  if (
    issues.errors.length > 0 &&
    request.ports.length + request.controls.length > 0 &&
    requestedPorts.length === 0 &&
    requestedControls.length === 0
  ) {
    return { success: false, value: null, errors: issues.errors };
  }

  const jointById: Map<string, IAutoMovieModelProducts.IJoint> = new Map();
  const restCoords: Map<string, number> = new Map();
  const balls: Map<string, IBall> = new Map();
  /** The ball that each coordinate of a ball belongs to. */
  const ballOfKey: Map<string, string> = new Map();
  /** The balls that rest away from the compiled layout. */
  const baseMovedJoints: Set<string> = new Set();
  for (const joint of compiled.joints) {
    jointById.set(joint.id, joint);
    if (joint.motion?.type !== "ball") restCoords.set(joint.id, homeOf(joint.id));
  }
  for (const [id, channel] of Object.entries(compiled.channels))
    restCoords.set(id, channel.rest);
  for (const { id, motion } of compiled.joints) {
    if (motion?.type !== "ball") continue;
    const [x, y, twist] = BALL_AXES.map((axis): string => {
      // No joint or channel may share the key, whatever names the model has.
      let key: string = JSON.stringify([id, axis]);
      while (restCoords.has(key) || jointById.has(key)) key += "'";
      restCoords.set(key, motion[axis].rest);
      ballOfKey.set(key, id);
      if (motion[axis].rest !== 0) baseMovedJoints.add(id);
      return key;
    }) as [string, string, string];
    const leaders: Set<string> = new Set();
    for (const axis of BALL_AXES) {
      const leader = motion[axis].rangeBy?.coordinate.of;
      if (leader !== undefined && leader !== id) leaders.add(leader);
    }
    balls.set(id, { motion, keys: { x, y, twist }, leaders, prepared: undefined });
  }
  const compiledLaws: (IPreparedLaw | undefined)[] = new Array<IPreparedLaw | undefined>(
    compiled.laws.length,
  );
  let lawsByTarget: Map<string, number[]> | undefined;
  let lawsByLeader: Map<string, number[]> | undefined;
  let latchesByLocked: Map<string, number[]> | undefined;
  const turnY = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const requestedControlSet: ReadonlySet<string> = new Set(requestedControls);
  const poseTargets: Set<string> = new Set();
  const restLinkFrames: Map<string, IAutoMovieTransform> = new Map();
  const restLinkCache: Map<string, IAutoMovieTransform> = new Map();
  // A link depends only on its own coordinate and the posed parent. Keep one
  // immutable frame per moving link, independent of unrelated branch edits.
  const latestFrames = new Map<string, {
    readonly parent: IAutoMovieTransform | undefined;
    /** The one coordinate of a hinge or slide, or the twist of a ball. */
    readonly coordinate: number;
    /** The swings of a ball, 0 for any other joint. */
    readonly x: number;
    readonly y: number;
    readonly frame: IAutoMovieTransform;
  }>();
  const ancestorsByLink: Map<string, readonly string[]> = new Map();
  const linkPlans = new Map<string, {
    readonly needed: ReadonlySet<string>;
    readonly laws: readonly number[];
  }>();
  const poseLawPlans: Map<string, readonly number[]> = new Map();
  let solidLawPlans: Map<string, readonly number[]> | undefined;
  let webLawPlans: Map<string, readonly number[]> | undefined;

  const preparedPorts: {
    readonly name: string;
    readonly link: string;
    readonly frame: IAutoMovieTransform;
    readonly ancestors: readonly string[];
    restFrame: IAutoMoviePartFrame | undefined;
  }[] = [];
  for (const portName of requestedPorts) {
    const port: IAutoMovieGeometryPartCompiled.IPort = compiled.ports[portName]!;
    const ancestors: readonly string[] = linkAncestorsOf(port.link);
    for (let i: number = 0; i < ancestors.length; ++i) poseTargets.add(ancestors[i]!);
    preparedPorts.push({
      name: portName,
      link: port.link,
      frame: port.frame,
      ancestors,
      restFrame: undefined,
    });
  }
  for (const ctrlName of requestedControls)
    poseTargets.add(compiled.controls[ctrlName]!.target);
  addBallLeaders(poseTargets, poseTargets);

  function homeOf(jointId: string): number {
    return Object.hasOwn(compiled.jointHomes, jointId) ? compiled.jointHomes[jointId]! : 0;
  }

  /** The key of a coordinate, which for a joint of one axis or a channel is its own id. */
  function keyOf(of: string, axis: string | null | undefined): string {
    const ball: IBall | undefined = balls.get(of);
    return ball !== undefined && (axis === "x" || axis === "y" || axis === "twist")
      ? ball.keys[axis]
      : of;
  }

  /** Add what narrows the ranges of the balls among some joints. */
  function addBallLeaders(joints: ReadonlySet<string>, out: Set<string>): void {
    for (const [id, { leaders }] of balls)
      if (joints.has(id)) for (const leader of leaders) out.add(leader);
  }

  function preparedBallOf(id: string, ball: IBall): IPartBall {
    return (ball.prepared ??= preparePartBall(
      id,
      ball.motion,
      ball.leaders,
      compiled.rootLink,
      (one) => jointById.get(one),
      (one) => (Object.hasOwn(compiled.channels, one) ? compiled.channels[one] : undefined),
      keyOf,
    ));
  }

  function restFrameOf(linkId: string): IAutoMovieTransform {
    let frame: IAutoMovieTransform | undefined = restLinkFrames.get(linkId);
    if (frame === undefined) {
      frame = Object.hasOwn(compiled.linkFrames, linkId)
        ? compiled.linkFrames[linkId]!
        : identity();
      restLinkFrames.set(linkId, frame);
    }
    return frame;
  }

  function linkAncestorsOf(linkId: string): readonly string[] {
    const chain: readonly string[] | undefined = ancestorsByLink.get(linkId);
    if (chain !== undefined) return chain;
    const list: string[] = [];
    let cur: string | null = linkId;
    while (cur !== null && cur !== compiled.rootLink) {
      if (jointById.has(cur)) list.push(cur);
      cur = Object.hasOwn(compiled.linkParents, cur) ? compiled.linkParents[cur]! : null;
    }
    ancestorsByLink.set(linkId, list);
    return list;
  }

  function addLinkAncestors(linkId: string, out: Set<string>): void {
    const chain: readonly string[] = linkAncestorsOf(linkId);
    for (let i: number = 0; i < chain.length; ++i) out.add(chain[i]!);
  }

  function activeLawsFor(
    needed: ReadonlySet<string>,
    commanded: ReadonlySet<string>,
    withLatches: boolean,
    expandCommandedForward: boolean,
    planCache?: Map<string, readonly number[]>,
  ): readonly number[] {
    if (compiled.laws.length === 0) return EMPTY_LAWS;
    if (planCache === undefined) {
      return collectActiveLaws(
        needed,
        commanded,
        withLatches,
        expandCommandedForward,
      );
    }
    const flags: string =
      (withLatches ? "1" : "0") + (expandCommandedForward ? "1" : "0");
    let key: string;
    if (commanded.size === 0) {
      key = flags;
    } else if (commanded.size === 1) {
      const only: string = commanded.values().next().value!;
      key = `${flags}:${only.length}:${only}`;
    } else {
      const sorted: string[] = [...commanded].sort(compareCodeUnits);
      let encoded: string = flags;
      for (let i: number = 0; i < sorted.length; ++i) {
        const id: string = sorted[i]!;
        encoded += `:${id.length}:${id}`;
      }
      key = encoded;
    }
    const cached: readonly number[] | undefined = planCache.get(key);
    if (cached !== undefined) return cached;
    const computed: readonly number[] = collectActiveLaws(
      needed,
      commanded,
      withLatches,
      expandCommandedForward,
    );
    if (planCache.size >= LAW_PLAN_CACHE_LIMIT) {
      planCache.delete(planCache.keys().next().value!);
    }
    planCache.set(key, computed);
    return computed;
  }

  function ensureLawsByTarget(): ReadonlyMap<string, readonly number[]> {
    if (!lawsByTarget) {
      lawsByTarget = new Map();
      for (let i: number = 0; i < compiled.laws.length; ++i) {
        const id: string = compiled.laws[i]!.id;
        const list: number[] | undefined = lawsByTarget.get(id);
        if (list) list.push(i);
        else lawsByTarget.set(id, [i]);
      }
    }
    return lawsByTarget;
  }

  function ensureLawsByLeader(): ReadonlyMap<string, readonly number[]> {
    if (!lawsByLeader) {
      lawsByLeader = new Map();
      for (let i: number = 0; i < compiled.laws.length; ++i) {
        for (const term of compiled.laws[i]!.terms) {
          addLeader(term.id, i);
          if (term.times !== undefined) addLeader(term.times, i);
        }
      }
    }
    return lawsByLeader;

    function addLeader(leaderId: string, lawIndex: number): void {
      const list: number[] | undefined = lawsByLeader!.get(leaderId);
      if (list) {
        if (list[list.length - 1] !== lawIndex) list.push(lawIndex);
      } else lawsByLeader!.set(leaderId, [lawIndex]);
    }
  }

  function ensureLatchesByLocked(): ReadonlyMap<string, readonly number[]> {
    if (!latchesByLocked) {
      latchesByLocked = new Map();
      for (let i: number = 0; i < compiled.latches.length; ++i) {
        const locked: string = compiled.latches[i]!.locked;
        const list: number[] | undefined = latchesByLocked.get(locked);
        if (list) list.push(i);
        else latchesByLocked.set(locked, [i]);
      }
    }
    return latchesByLocked;
  }

  function collectActiveLaws(
    needed: ReadonlySet<string>,
    commanded: ReadonlySet<string>,
    withLatches: boolean,
    expandCommandedForward: boolean = true,
  ): readonly number[] {
    if (compiled.laws.length === 0) return [];
    const byTarget = ensureLawsByTarget();
    const byLocked =
      withLatches && compiled.latches.length > 0
        ? ensureLatchesByLocked()
        : undefined;
    const active: Set<number> = new Set();
    const seenTargets: Set<string> = new Set();
    const backQueue: string[] = [];
    const enqueueTarget = (id: string): void => {
      if (seenTargets.has(id)) return;
      seenTargets.add(id);
      backQueue.push(id);
    };
    for (const id of needed) enqueueTarget(id);
    if (expandCommandedForward)
      for (const id of commanded) enqueueTarget(id);
    const seenLatches: Set<number> = new Set();
    const pullLatchesFor = (targetId: string): void => {
      if (!byLocked) return;
      const latchIndices = byLocked.get(targetId);
      if (!latchIndices) return;
      for (const i of latchIndices) {
        if (seenLatches.has(i)) continue;
        seenLatches.add(i);
        const latch: IAutoMovieGeometryPartCompiled.ILatch = compiled.latches[i]!;
        enqueueTarget(latch.by);
        if (latch.also !== undefined) {
          for (let j: number = 0; j < latch.also.length; ++j)
            enqueueTarget(latch.also[j]!.by);
        }
      }
    };
    const drainBackward = (): void => {
      while (backQueue.length > 0) {
        const target: string = backQueue.pop()!;
        pullLatchesFor(target);
        const indices = byTarget.get(target);
        if (!indices) continue;
        for (const idx of indices) {
          if (active.has(idx)) continue;
          active.add(idx);
          for (const term of compiled.laws[idx]!.terms) {
            enqueueTarget(term.id);
            if (term.times !== undefined) enqueueTarget(term.times);
          }
        }
      }
    };
    drainBackward();
    if (expandCommandedForward && commanded.size > 0) {
      const byLeader = ensureLawsByLeader();
      const seenForward: Set<string> = new Set();
      const fwdQueue: string[] = [];
      const enqueueForward = (id: string): void => {
        if (seenForward.has(id)) return;
        seenForward.add(id);
        fwdQueue.push(id);
      };
      for (const id of commanded) enqueueForward(id);
      while (fwdQueue.length > 0) {
        const leader: string = fwdQueue.pop()!;
        const indices = byLeader.get(leader);
        if (!indices) continue;
        for (const idx of indices) {
          const target: string = compiled.laws[idx]!.id;
          enqueueTarget(target);
          enqueueForward(target);
        }
      }
      drainBackward();
    }
    if (active.size <= 1) return [...active];
    return [...active].sort((a, b) => a - b);
  }

  // Pose-only readers never need the solids or their inverse rest frames.
  let solidEntries: ReturnType<typeof prepareSolids> | undefined;
  let solidTargets: Set<string> | undefined;
  let formedSolids: ReturnType<typeof prepareFormedSolids> | undefined;
  let webEvaluators:
    | readonly {
        readonly id: string;
        readonly evaluator: ReturnType<typeof preparePartWebMesh>;
      }[]
    | undefined;
  let webTargets: Set<string> | undefined;
  function prepareWebs() {
    const targets: Set<string> = new Set();
    const list: {
      readonly id: string;
      readonly evaluator: ReturnType<typeof preparePartWebMesh>;
    }[] = [];
    for (const [webId, web] of Object.entries(compiled.webs ?? {})) {
      for (const anchor of web.anchors) addLinkAncestors(anchor.link, targets);
      list.push({ id: webId, evaluator: preparePartWebMesh(web) });
    }
    addBallLeaders(targets, targets);
    webTargets = targets;
    webLawPlans = new Map();
    return list;
  }
  interface ISolidLink {
    readonly link: string;
    readonly ancestors: readonly string[];
    invRestLink?: IAutoMovieTransform;
    posed?: IAutoMovieTransform;
    move?: ReturnType<typeof prepareCompose>;
  }
  interface ISolidEntry {
    readonly partId: string;
    readonly linkInfo: ISolidLink | null;
    placed?: {
      readonly source: readonly IAutoMoviePhysicalShape[];
      readonly frame: IAutoMovieTransform;
      readonly shapes: readonly IAutoMoviePhysicalShape[];
    };
  }

  function prepareSolids(): ISolidEntry[] {
    const linkInfoByLink = new Map<string, ISolidLink>();
    const targets: Set<string> = new Set();
    formedSolids = prepareFormedSolids(compiled.solids, compiled.forms, {
      link: (link) => (link === compiled.rootLink ? null : restFrameOf(link)),
      channel: (id) => {
        targets.add(id);
        return restCoords.get(id)!;
      },
    });
    const entries = Object.keys(compiled.solids).filter((id) => compiled.solids[id]!.length > 0).map((partId) => {
      const link: string = Object.hasOwn(compiled.links, partId)
        ? compiled.links[partId]!
        : compiled.rootLink;
      if (link === compiled.rootLink) {
        return { partId, linkInfo: null };
      }
      let linkInfo = linkInfoByLink.get(link);
      if (linkInfo === undefined) {
        const ancestors: readonly string[] = linkAncestorsOf(link);
        for (let i: number = 0; i < ancestors.length; ++i) targets.add(ancestors[i]!);
        linkInfo = { link, ancestors };
        linkInfoByLink.set(link, linkInfo);
      }
      return { partId, linkInfo };
    });
    addBallLeaders(targets, targets);
    solidTargets = targets;
    solidLawPlans = new Map();
    return entries;
  }

  // Index once on first demand. A drive never carries the fixed root.
  type Moment = IAutoMovieCombinePhysicalMassProperties.IPart;
  type Local = IAutoMovieGeometryPartCompiled.IMassItem;
  let momentsByLink: Map<string, Moment[]> | undefined;
  let pending: Map<string, Local[]> | undefined;
  function momentsOf(link: string): readonly Moment[] | undefined {
    if (!momentsByLink) {
      momentsByLink = new Map();
      const publishedMoments = Object.entries(compiled.moments);
      if (publishedMoments.length > 0) {
        for (const [id, moment] of publishedMoments) {
          const owner = Object.hasOwn(compiled.links, id)
            ? compiled.links[id]!
            : compiled.rootLink;
          if (owner === compiled.rootLink) continue;
          const list = momentsByLink.get(owner);
          if (list) list.push(moment);
          else momentsByLink.set(owner, [moment]);
        }
      } else if (compiled.deferredMass) {
        pending = new Map();
        for (const item of compiled.deferredMass) {
          if (item.link === compiled.rootLink) continue;
          const list = pending.get(item.link);
          if (list) list.push(item);
          else pending.set(item.link, [item]);
        }
      }
    }
    const items = pending?.get(link);
    if (!items) return momentsByLink.get(link);
    const frame = restFrameOf(link);
    const point = preparePoint({ position: frame.translation, rotation: frame.rotation });
    // Match the published moments' code-unit insertion order and array-index
    // enumeration order. Do not reorder the assembly's retained contributions.
    const ordered: Record<string, Moment> = Object.create(null);
    for (const item of items.sort((a, b) => compareCodeUnits(a.partId, b.partId))) {
      let rotation: Moment["inertiaRotation"] | undefined;
      ordered[item.partId] = {
        mass: item.mass,
        centerOfMass: point(item.localCom),
        inertia: item.inertia,
        // A slide needs only mass and center. A parent hinge may ask later.
        get inertiaRotation() {
          rotation ??= multiply(frame.rotation, item.localInertiaRotation);
          return rotation;
        },
      };
    }
    const placed = Object.values(ordered);
    pending?.delete(link);
    momentsByLink.set(link, placed);
    return placed;
  }

  let loads: Map<string, IAutoMovieGeometryPartPoseReader.IDriveLoad> | undefined;
  const reader: IAutoMovieGeometryPartPoseReader = {
    pose(
      values: Readonly<Record<string, number>>,
      from?: Readonly<Record<string, number>>,
    ): IAutoMovieResult<
      IAutoMoviePartPose,
      IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
      IAutoMoviePartPose | null
    > {
      return modelResult("model.reader", (told: ModelIssues): IAutoMoviePartPose => {
        let priorCoords: Map<string, number> | undefined;
        if (from) {
          const fromIssues: ModelIssues = new ModelIssues();
          priorCoords = resolveCoordinates(
            from,
            requestedControlSet,
            poseTargets,
            fromIssues,
            undefined,
            true,
            true,
            poseLawPlans,
          );
          for (const error of fromIssues.errors)
            told.errors.push({ ...error, segments: ["from", ...error.segments] });
          for (const warning of fromIssues.warnings)
            told.warnings.push({ ...warning, segments: ["from", ...warning.segments] });
        }
        const coords: Map<string, number> = resolveCoordinates(
          values,
          requestedControlSet,
          poseTargets,
          told,
          priorCoords,
          true,
          priorCoords !== undefined,
          poseLawPlans,
        );
        const movedJoints: ReadonlySet<string> | null = collectMovedJoints(coords);
        let linkCache: Map<string, IAutoMovieTransform> | undefined;
        const outPorts: Record<string, IAutoMoviePartFrame> = {};
        for (let i: number = 0; i < preparedPorts.length; ++i) {
          const portEntry = preparedPorts[i]!;
          if (!anyMoved(portEntry.ancestors, movedJoints)) {
            portEntry.restFrame ??= transformToPartFrame(
              compose(restLinkFrameOf(portEntry.link), portEntry.frame),
            );
            const restFrame: IAutoMoviePartFrame = portEntry.restFrame;
            setOwnProperty(outPorts, portEntry.name, {
              xyz: [restFrame.xyz[0], restFrame.xyz[1], restFrame.xyz[2]],
              xyzw: [
                restFrame.xyzw[0],
                restFrame.xyzw[1],
                restFrame.xyzw[2],
                restFrame.xyzw[3],
              ],
            });
            continue;
          }
          linkCache ??= new Map();
          const linkTransform: IAutoMovieTransform = evalLink(
            portEntry.link,
            coords,
            movedJoints,
            linkCache,
          );
          setOwnProperty(
            outPorts,
            portEntry.name,
            transformToPartFrame(compose(linkTransform, portEntry.frame)),
          );
        }
        const outValues: Record<string, number> = {};
        for (let i: number = 0; i < requestedControls.length; ++i) {
          const ctrlName: string = requestedControls[i]!;
          const ctrl: IAutoMovieGeometryPartCompiled.IControl =
            compiled.controls[ctrlName]!;
          setOwnProperty(
            outValues,
            ctrlName,
            readCoord(coords, keyOf(ctrl.target, ctrl.axisId), ctrl.home),
          );
        }
        return { ports: outPorts, values: outValues };
      });
    },

    linkFrame(
      link: string,
      values: Readonly<Record<string, number>>,
    ): IAutoMovieTransform | null {
      return reader.linkFrameResult(link, values).value;
    },

    linkFrameResult(
      link: string,
      values: Readonly<Record<string, number>>,
    ): IAutoMovieResult<
      IAutoMovieTransform,
      IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
      IAutoMovieTransform | null
    > {
      return modelResult("model.reader", (told: ModelIssues): IAutoMovieTransform => {
        if (!Object.hasOwn(compiled.linkFrames, link)) {
          told.fail(
            "model.reader",
            "reference",
            ["link"],
            `Unknown link "${link}" on model "${compiled.id}".`,
            link,
          );
        }
        // Link probes neither follow commanded neighbors nor read latch history.
        // Their backward law closure therefore depends only on the link.
        let plan = linkPlans.get(link);
        if (!plan) {
          const needed = new Set(linkAncestorsOf(link));
          addBallLeaders(needed, needed);
          const laws = compiled.laws.length
            ? collectActiveLaws(needed, new Set<string>(), false, false)
            : EMPTY_LAWS;
          linkPlans.set(link, plan = { needed, laws });
        }
        const coords: Map<string, number> = resolveCoordinates(
          values,
          null,
          plan.needed,
          told,
          undefined,
          false,
          false,
          undefined,
          plan.laws,
        );
        const movedJoints: ReadonlySet<string> | null = collectMovedJoints(coords);
        const frame: IAutoMovieTransform = evalLink(
          link,
          coords,
          movedJoints,
          new Map(),
        );
        return {
          translation: { ...frame.translation },
          rotation: { ...frame.rotation },
          scale: { ...frame.scale },
        };
      });
    },

    solids(
      values: Readonly<Record<string, number>>,
    ): IAutoMovieResult<
      readonly IAutoMoviePhysicalShape[],
      IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
      readonly IAutoMoviePhysicalShape[] | null
    > {
      return modelResult(
        "model.reader",
        (told: ModelIssues): readonly IAutoMoviePhysicalShape[] => {
          solidEntries ??= prepareSolids();
          const coords: Map<string, number> = resolveCoordinates(
            values,
            null,
            solidTargets!,
            told,
            undefined,
            true,
            false,
            solidLawPlans,
          );
          const movedJoints: ReadonlySet<string> | null = collectMovedJoints(coords);
          let linkCache: Map<string, IAutoMovieTransform> | undefined;
          const result: IAutoMoviePhysicalShape[] = [];
          const channel = (id: string): number => readCoord(coords, id);
          for (const entry of solidEntries) {
            // Read the form on every question so a retained failure is still reported.
            const shapes = formedSolids!(entry.partId, channel, told);
            if (!shapes.length) continue;
            const info = entry.linkInfo;
            if (!info || !anyMoved(info.ancestors, movedJoints)) {
              for (const shape of shapes) result.push(shape);
              continue;
            }
            linkCache ??= new Map();
            const frame = evalLink(info.link, coords, movedJoints, linkCache);
            if (entry.placed?.source !== shapes || entry.placed.frame !== frame) {
              if (info.posed !== frame || !info.move) {
                const delta = compose(frame, info.invRestLink ??= invertRigid(restFrameOf(info.link)));
                info.move = prepareCompose({ position: delta.translation, rotation: delta.rotation });
                info.posed = frame;
              }
              const move = info.move;
              const placed = shapes.map((shape) => {
                const transform = move(shape.transform);
                Object.freeze(transform.position);
                Object.freeze(transform.rotation);
                return Object.freeze({ ...shape, transform: Object.freeze(transform) });
              });
              entry.placed = { source: shapes, frame, shapes: placed };
            }
            for (const shape of entry.placed.shapes) result.push(shape);
          }
          return result;
        },
      );
    },

    webs(
      values: Readonly<Record<string, number>>,
      onStripUpdate?: (webId: string, strip: number) => void,
    ): IAutoMovieResult<
      Readonly<Record<string, IAutoMovieMesh>>,
      IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
      Readonly<Record<string, IAutoMovieMesh>> | null
    > {
      return modelResult(
        "model.reader",
        (told: ModelIssues): Readonly<Record<string, IAutoMovieMesh>> => {
          webEvaluators ??= prepareWebs();
          const coords: Map<string, number> = resolveCoordinates(
            values,
            null,
            webTargets!,
            told,
            undefined,
            true,
            false,
            webLawPlans,
          );
          const movedJoints: ReadonlySet<string> | null = collectMovedJoints(coords);
          const linkCache: Map<string, IAutoMovieTransform> = new Map();
          const linkFrameOf = (link: string): IAutoMovieTransform =>
            evalLink(link, coords, movedJoints, linkCache);
          const out: Record<string, IAutoMovieMesh> = {};
          // Notify only once every web has published its snapshot. A callback
          // may ask this same reader about a different pose.
          const updates: [string, number][] | undefined = onStripUpdate ? [] : undefined;
          for (const { id, evaluator } of webEvaluators) {
            setOwnProperty(
              out,
              id,
              evaluator.evaluate(
                linkFrameOf,
                updates
                  ? (strip: number): void => { updates.push([id, strip]); }
                  : undefined,
              ),
            );
          }
          if (updates && onStripUpdate)
            for (const [id, strip] of updates) onStripUpdate(id, strip);
          return out;
        },
      );
    },

    driveInertia(
      control: string,
    ): IAutoMovieResult<
      IAutoMovieGeometryPartPoseReader.IDriveLoad,
      IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
      null
    > {
      if (!Object.hasOwn(compiled.controls, control)) {
        return {
          success: false,
          value: null,
          errors: [
            familyFinding(
              "model.product",
              "reference",
              ["control"],
              control,
              `Unknown public control "${control}".`,
              "Select a declared joint control.",
            ),
          ],
        };
      }
      const ctrl: IAutoMovieGeometryPartCompiled.IControl =
        compiled.controls[control]!;
      if (ctrl.kind !== "joint") {
        return {
          success: false,
          value: null,
          errors: [
            familyFinding(
              "model.product",
              "unsupported",
              ["control"],
              control,
              `Control "${control}" is a channel, not a kinematic joint.`,
              "Select a kinematic joint control.",
            ),
          ],
        };
      }
      const joint: IAutoMovieModelProducts.IJoint | undefined = jointById.get(
        ctrl.target,
      );
      // The axes of a ball stand in the order of its coordinates.
      const axis: IAutoMovieModelProducts.IAxis | undefined = joint?.axes[
        balls.has(joint.id) ? BALL_AXES.findIndex((one) => one === ctrl.axisId) : 0
      ];
      if (!axis) {
        return {
          success: false,
          value: null,
          errors: [
            familyFinding(
              "model.product",
              "reference",
              ["control"],
              control,
              joint
                ? `Control "${control}" names no axis of joint "${ctrl.target}".`
                : `Missing joint "${ctrl.target}" for control "${control}".`,
              "Select a declared joint control.",
            ),
          ],
        };
      }

      const driven: string = keyOf(ctrl.target, ctrl.axisId);
      const known = loads?.get(driven);
      if (known) return { success: true, value: known };
      const keep = (value: IAutoMovieGeometryPartPoseReader.IDriveLoad) => {
        loads ??= new Map();
        loads.set(driven, value);
        return { success: true as const, value };
      };

      // Collect the joint link and all moving descendant links once.
      const subtreeLinks: Set<string> = new Set();
      const stack: string[] = [ctrl.target];
      while (stack.length > 0) {
        const current: string = stack.pop()!;
        if (subtreeLinks.has(current)) continue;
        subtreeLinks.add(current);
        for (const child of Object.hasOwn(compiled.linkChildren, current)
          ? compiled.linkChildren[current]!
          : []) {
          stack.push(child);
        }
      }

      const rows: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
      let mass: number = 0;
      let first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const link of subtreeLinks) {
        const list = momentsOf(link);
        if (!list) continue;
        for (const moment of list) {
          rows.push(moment);
          mass += moment.mass;
          first = add(first, scale(moment.centerOfMass, moment.mass));
        }
      }
      const jointFrame: IAutoMovieTransform = restFrameOf(ctrl.target);
      if (mass === 0) {
        return keep({ mass: 0, centerOfMass: { ...jointFrame.translation }, axisInertia: 0 });
      }
      const centerOfMass: IAutoMovieVector3 =
        rows.length === 1 ? { ...rows[0]!.centerOfMass } : scale(first, 1 / mass);
      if (axis.unit === "m") {
        return keep({ mass, centerOfMass, axisInertia: mass });
      }
      const tensorAboutJoint: number[][] = preparePhysicalInertiaTensor(rows)(
        rows,
        jointFrame.translation,
      );
      const axisDir: IAutoMovieVector3 = rotateVector(
        jointFrame.rotation,
        axis.direction,
      );
      const tx: number =
        tensorAboutJoint[0]![0]! * axisDir.x +
        tensorAboutJoint[0]![1]! * axisDir.y +
        tensorAboutJoint[0]![2]! * axisDir.z;
      const ty: number =
        tensorAboutJoint[1]![0]! * axisDir.x +
        tensorAboutJoint[1]![1]! * axisDir.y +
        tensorAboutJoint[1]![2]! * axisDir.z;
      const tz: number =
        tensorAboutJoint[2]![0]! * axisDir.x +
        tensorAboutJoint[2]![1]! * axisDir.y +
        tensorAboutJoint[2]![2]! * axisDir.z;
      const axisInertia: number = dot(axisDir, { x: tx, y: ty, z: tz });
      return keep({ mass, centerOfMass, axisInertia });
    },
  };

  return issues.errors.length === 0
    ? { success: true, value: reader }
    : { success: false, value: reader, errors: issues.errors };

  function readCoord(
    coords: ReadonlyMap<string, number>,
    id: string,
    fallback: number = 0,
  ): number {
    const known: number | undefined = coords.get(id);
    if (known !== undefined) return known;
    return restCoords.get(id) ?? fallback;
  }

  function resolveCoordinates(
    supplied: Readonly<Record<string, number>>,
    allowedControls: ReadonlySet<string> | null,
    neededTargets: ReadonlySet<string>,
    told: ModelIssues,
    before?: ReadonlyMap<string, number>,
    expandCommandedForward: boolean = true,
    withLatches: boolean = before !== undefined,
    planCache?: Map<string, readonly number[]>,
    preparedLaws?: readonly number[],
  ): Map<string, number> {
    const coords: Map<string, number> = new Map();

    const writtenTargets: Map<string, string> = new Map();
    const commanded: Set<string> = new Set();

    for (const ctrlName in supplied) {
      if (!Object.hasOwn(supplied, ctrlName)) continue;
      const rawValue: number = supplied[ctrlName]!;
      if (!Object.hasOwn(compiled.controls, ctrlName)) {
        told.tell(
          "model.reader",
          "reference",
          ["values", ctrlName],
          `Unknown control "${ctrlName}".`,
          ctrlName,
        );
        continue;
      }
      if (allowedControls !== null && !allowedControls.has(ctrlName)) {
        told.tell(
          "model.reader",
          "reference",
          ["values", ctrlName],
          `Control "${ctrlName}" was not requested in prepare().`,
          ctrlName,
        );
        continue;
      }
      const ctrl: IAutoMovieGeometryPartCompiled.IControl =
        compiled.controls[ctrlName]!;
      if (!ctrl.writable) {
        told.tell(
          "model.reader",
          "unsupported",
          ["values", ctrlName],
          `Control "${ctrlName}" is a ${ctrl.drive} coordinate and cannot be commanded directly.`,
          ctrlName,
        );
        continue;
      }
      const key: string = keyOf(ctrl.target, ctrl.axisId);
      const priorControl: string | undefined = writtenTargets.get(key);
      if (priorControl !== undefined) {
        told.tell(
          "model.reader",
          "conflict",
          ["values", ctrlName],
          `Conflicting drivers: "${priorControl}" and "${ctrlName}" both command ${key === ctrl.target ? "" : `${ctrl.axisId} of `}"${ctrl.target}".`,
          ctrlName,
        );
        continue;
      }
      writtenTargets.set(key, ctrlName);
      if (Math.abs(rawValue) === Infinity) {
        told.tell(
          "model.reader",
          "range",
          ["values", ctrlName],
          `Non-representable coordinate value on "${ctrlName}".`,
          null,
        );
        continue;
      }
      // The limits of a ball depend on its other coordinates, so they wait for the whole pose.
      if (ctrl.range !== null && !ballOfKey.has(key)) {
        if (rawValue >= ctrl.range[0] && rawValue <= ctrl.range[1]) {
          // Coordinate inside limits.
        } else {
          told.tell(
            "model.reader",
            "range",
            ["values", ctrlName],
            `Control "${ctrlName}" value ${rawValue} ${ctrl.unit} lies outside [${ctrl.range[0]}, ${ctrl.range[1]}] ${ctrl.unit}.`,
            rawValue,
          );
        }
      }
      coords.set(key, rawValue);
      commanded.add(key);
    }

    // The limits of a commanded ball need what narrows them, wherever the ball stands.
    const needed: ReadonlySet<string> = withCommandedLeaders(neededTargets, commanded);
    const activeLaws: readonly number[] = preparedLaws !== undefined && needed === neededTargets
      ? preparedLaws
      : activeLawsFor(needed, commanded, withLatches, expandCommandedForward, planCache);
    const locks: readonly ILock[] = before
      ? listLocks(coords, commanded, before, needed, activeLaws)
      : [];
    for (const { latch, present } of locks) {
      const asked: number = readCoord(coords, latch.locked);
      coords.set(latch.locked, present);
      if (commanded.has(latch.locked) && !isRounding(asked, present))
        tellLocked(latch, writtenTargets.get(latch.locked)!, asked, present);
    }
    if (activeLaws.length > 0)
      followLaws(coords, commanded, writtenTargets, told, activeLaws, before);
    for (const { latch, present } of locks) {
      const value: number = readCoord(coords, latch.locked);
      if (!isRounding(value, present))
        tellLocked(latch, latch.locked, value, present);
    }
    for (const [id, ball] of balls) tellBall(id, ball);
    return coords;

    /** Tell where a ball that this pose moves or narrows leaves its limits. */
    function tellBall(id: string, ball: IBall): void {
      const { keys, leaders } = ball;
      if (
        !BALL_AXES.some((axis) => coords.has(keys[axis])) &&
        ![...leaders].some((leader) =>
          coords.has(leader) || BALL_AXES.some((axis) => coords.has(keyOf(leader, axis))))
      )
        return;
      const excesses = preparedBallOf(id, ball).exceed((key) => readCoord(coords, key));
      for (const { of, value, least, most } of excesses) {
        const written: string | undefined = of === "swing"
          ? writtenTargets.get(keys.x) ?? writtenTargets.get(keys.y)
          : writtenTargets.get(keys[of]);
        told.tell(
          "model.reader",
          "range",
          ["values", written ?? id],
          of === "swing"
            ? `The swing of ball "${id}" stands ${value} deg from the pole of its border, beyond ${most} deg.`
            : `Coordinate ${of} of ball "${id}" at ${value} deg lies outside [${least}, ${most}] deg at this pose.`,
          value,
        );
      }
    }

    function tellLocked(
      latch: IAutoMovieGeometryPartCompiled.ILatch,
      name: string,
      value: number,
      present: number,
    ): void {
      const [least, most] = "free" in latch ? latch.free : latch.engaged;
      const where = "free" in latch ? "outside" : "inside";
      const extra: string =
        latch.also === undefined
          ? ""
          : latch.also
              .map(({ by, range }) => ` and "${by}" is inside [${range[0]}, ${range[1]}]`)
              .join("");
      told.tell(
        "model.reader",
        "conflict",
        ["values", name],
        `Latch "${latch.id}" keeps "${latch.locked}" at ${present} and not at ${value} while "${latch.by}" is ${where} [${least}, ${most}]${extra}.`,
        value,
      );
    }
  }

  /** The needed coordinates with what narrows the commanded balls, or the same set without any. */
  function withCommandedLeaders(
    needed: ReadonlySet<string>,
    commanded: ReadonlySet<string>,
  ): ReadonlySet<string> {
    let more: Set<string> | undefined;
    for (const { keys, leaders } of balls.values()) {
      if (!BALL_AXES.some((axis) => commanded.has(keys[axis]))) continue;
      for (const leader of leaders)
        if (!needed.has(leader)) (more ??= new Set(needed)).add(leader);
    }
    return more ?? needed;
  }

  /** The latches that are shut before and after a move, with the values that they keep. */
  function listLocks(
    asked: ReadonlyMap<string, number>,
    commanded: ReadonlySet<string>,
    before: ReadonlyMap<string, number>,
    neededTargets: ReadonlySet<string>,
    activeLaws: readonly number[],
  ): readonly ILock[] {
    if (compiled.latches.length === 0) return [];
    const byLocked = ensureLatchesByLocked();
    const candidateIndices: Set<number> = new Set();
    const addTarget = (target: string): void => {
      const list = byLocked.get(target);
      if (!list) return;
      for (const idx of list) candidateIndices.add(idx);
    };
    for (const id of neededTargets) addTarget(id);
    for (const id of commanded) addTarget(id);
    for (const id of before.keys()) addTarget(id);
    for (const lawIdx of activeLaws) addTarget(compiled.laws[lawIdx]!.id);
    if (candidateIndices.size === 0) return [];

    const byTarget = compiled.laws.length > 0 ? ensureLawsByTarget() : undefined;
    // Check `before` first; only latches still shut in `before` need `after` inspection,
    // and only law-driven gates among those need a minimal preview law pass.
    const pendingBeforeLaws: Set<string> = new Set();
    const candidates: IAutoMovieGeometryPartCompiled.ILatch[] = [];
    for (const idx of candidateIndices) {
      const latch = compiled.latches[idx]!;
      candidates.push(latch);
      if (byTarget) {
        if (!before.has(latch.by) && byTarget.has(latch.by))
          pendingBeforeLaws.add(latch.by);
        if (latch.also !== undefined) {
          for (let j: number = 0; j < latch.also.length; ++j) {
            const gateId: string = latch.also[j]!.by;
            if (!before.has(gateId) && byTarget.has(gateId))
              pendingBeforeLaws.add(gateId);
          }
        }
      }
    }
    let resolvedBefore: ReadonlyMap<string, number> = before;
    if (pendingBeforeLaws.size > 0) {
      const beforeLaws = collectActiveLaws(pendingBeforeLaws, new Set(), false, false);
      if (beforeLaws.length > 0) {
        const expanded = new Map(before);
        followLaws(expanded, new Set(), new Map(), new ModelIssues(), beforeLaws);
        resolvedBefore = expanded;
      }
    }

    const readBeforeGate = (id: string): number => readCoord(resolvedBefore, id);
    const shutBefore: IAutoMovieGeometryPartCompiled.ILatch[] = [];
    const previewGates: Set<string> = new Set();
    for (const latch of candidates) {
      if (!isLocked(latch, readBeforeGate, false)) continue;
      shutBefore.push(latch);
      if (byTarget) {
        if (latch.by !== latch.locked && byTarget.has(latch.by))
          previewGates.add(latch.by);
        if (latch.also !== undefined) {
          for (let j: number = 0; j < latch.also.length; ++j) {
            const gateId: string = latch.also[j]!.by;
            if (gateId !== latch.locked && byTarget.has(gateId))
              previewGates.add(gateId);
          }
        }
      }
    }
    if (shutBefore.length === 0) return [];

    let after: ReadonlyMap<string, number> = asked;
    if (previewGates.size > 0) {
      const previewLaws = collectActiveLaws(previewGates, new Set(), false, false);
      if (previewLaws.length > 0) {
        const preview = new Map(asked);
        followLaws(preview, commanded, new Map(), new ModelIssues(), previewLaws);
        after = preview;
      }
    }

    const readAfterGate = (id: string): number => readCoord(after, id);
    const locked: ILock[] = [];
    for (const latch of shutBefore) {
      if (!isLocked(latch, readAfterGate, true)) continue;
      locked.push({ latch, present: readCoord(resolvedBefore, latch.locked) });
    }
    return locked;
  }

  /** Lay the reachable couplings over the coordinates, each leader before its followers. */
  function followLaws(
    coords: Map<string, number>,
    commanded: ReadonlySet<string>,
    writtenTargets: ReadonlyMap<string, string>,
    told: ModelIssues,
    activeLaws: readonly number[],
    before?: ReadonlyMap<string, number>,
  ): void {
    /** The coordinates that a law has set, and leaves no room. */
    const held: Set<string> = new Set();
    const read = (id: string): number => readCoord(coords, id);
    const readBefore = before
      ? (id: string): number => readCoord(before, id)
      : undefined;
    for (const idx of activeLaws) {
      compiledLaws[idx] ??= prepareLaw(compiled.laws[idx]!);
      const law: IPreparedLaw = compiledLaws[idx];
      const asked: number = readCoord(coords, law.id);
      const [least, most] = law.evaluate(read, readBefore);
      let value: number = Math.max(least, Math.min(most, asked));
      if (
        (held.has(law.id) || commanded.has(law.id)) &&
        !isRounding(asked, value)
      )
        told.tell(
          "model.reader",
          held.has(law.id) ? "conflict" : "range",
          ["values", writtenTargets.get(law.id) ?? law.id],
          `Coordinate "${law.id}" stands at ${value}, because a coupling leaves it [${least}, ${most}] and not ${asked}.`,
          asked,
        );
      if (least === most) held.add(law.id);
      const joint: IAutoMovieModelProducts.IJoint | undefined = jointById.get(
        law.id,
      );
      const range = joint?.axes[0]?.range ?? null;
      // A value of its own is told already where it lies outside.
      if (range !== null && value !== asked) {
        const endpoint: number = Math.max(range[0], Math.min(range[1], value));
        // A scaled ratio times its full travel can round just past the scaled endpoint.
        if (value !== endpoint &&
          Math.abs(value - endpoint) <= Number.EPSILON * Math.abs(endpoint))
          value = endpoint;
        else if (value !== endpoint) {
          told.tell(
            "model.reader",
            "range",
            ["values", law.id],
            `Coupled follower "${law.id}" reached ${value}, outside [${range[0]}, ${range[1]}].`,
            value,
          );
        }
      }
      coords.set(law.id, value);
    }
  }

  function collectMovedJoints(
    coords: ReadonlyMap<string, number>,
  ): ReadonlySet<string> | null {
    let moved: Set<string> | null =
      baseMovedJoints.size > 0 ? new Set(baseMovedJoints) : null;
    for (const [key, val] of coords) {
      const ball: string | undefined = ballOfKey.get(key);
      const id: string = ball ?? key;
      if (ball === undefined && (!jointById.has(id) || balls.has(id))) continue;
      const away: boolean = ball === undefined
        ? val !== homeOf(id)
        : BALL_AXES.some((axis) => readCoord(coords, balls.get(ball)!.keys[axis]) !== 0);
      if (away) {
        moved ??= new Set();
        moved.add(id);
      } else if (moved !== null) {
        moved.delete(id);
      }
    }
    return moved !== null && moved.size > 0 ? moved : null;
  }

  function restLinkFrameOf(linkId: string): IAutoMovieTransform {
    const cached: IAutoMovieTransform | undefined = restLinkCache.get(linkId);
    if (cached !== undefined) return cached;
    if (linkId === compiled.rootLink) {
      const rootTransform: IAutoMovieTransform = identity();
      restLinkCache.set(linkId, rootTransform);
      return rootTransform;
    }
    const joint: IAutoMovieModelProducts.IJoint | undefined = jointById.get(linkId);
    if (!joint) {
      const rest: IAutoMovieTransform = restFrameOf(linkId);
      restLinkCache.set(linkId, rest);
      return rest;
    }
    const parentId: string | null = Object.hasOwn(compiled.linkParents, linkId)
      ? compiled.linkParents[linkId]!
      : null;
    const parentTransform: IAutoMovieTransform =
      parentId === null ? identity() : restLinkFrameOf(parentId);
    const rest: IAutoMovieTransform = compose(parentTransform, joint.rest);
    restLinkCache.set(linkId, rest);
    return rest;
  }

  function evalLink(
    linkId: string,
    coords: ReadonlyMap<string, number>,
    moved: ReadonlySet<string> | null,
    cache: Map<string, IAutoMovieTransform>,
  ): IAutoMovieTransform {
    const cached: IAutoMovieTransform | undefined = cache.get(linkId);
    if (cached !== undefined) return cached;
    if (linkId === compiled.rootLink) return restLinkFrameOf(linkId);
    const joint: IAutoMovieModelProducts.IJoint | undefined = jointById.get(linkId);
    if (!joint) return restLinkFrameOf(linkId);
    const ancestors: readonly string[] = linkAncestorsOf(linkId);
    if (!anyMoved(ancestors, moved)) return restLinkFrameOf(linkId);
    const parentId: string | null = Object.hasOwn(compiled.linkParents, linkId)
      ? compiled.linkParents[linkId]!
      : null;
    let parentMoved: boolean = false;
    if (moved !== null) {
      for (let i: number = 1; i < ancestors.length; ++i) {
        if (moved.has(ancestors[i]!)) {
          parentMoved = true;
          break;
        }
      }
    }
    const parent = parentMoved && parentId !== null
      ? evalLink(parentId, coords, moved, cache)
      : undefined;
    const ball: IBall | undefined = balls.get(linkId);
    const home: number = ball === undefined ? homeOf(linkId) : 0;
    const x: number = ball === undefined ? 0 : readCoord(coords, ball.keys.x);
    const y: number = ball === undefined ? 0 : readCoord(coords, ball.keys.y);
    const current: number = readCoord(coords, ball?.keys.twist ?? linkId, home);
    const retained = latestFrames.get(linkId);
    if (
      retained &&
      retained.parent === parent &&
      Object.is(retained.coordinate, current) &&
      Object.is(retained.x, x) &&
      Object.is(retained.y, y)
    ) {
      cache.set(linkId, retained.frame);
      return retained.frame;
    }
    const baseFrame = parentMoved ? compose(parent ?? identity(), joint.rest) : restLinkFrameOf(linkId);
    const delta: number = current - home;
    if (delta === 0 && x === 0 && y === 0) {
      latestFrames.set(linkId, { parent, coordinate: current, x, y, frame: baseFrame });
      cache.set(linkId, baseFrame);
      return baseFrame;
    }
    const axis = joint.axes[0]!;
    const result: IAutoMovieTransform =
      axis.unit === "deg"
        ? {
            translation: {
              x: baseFrame.translation.x + 0,
              y: baseFrame.translation.y + 0,
              z: baseFrame.translation.z + 0,
            },
            rotation: normalize(multiply(
              baseFrame.rotation,
              ball === undefined
                ? turnY(delta)
                : preparedBallOf(linkId, ball).turn((key) => readCoord(coords, key)),
            )),
            scale: { x: 1, y: 1, z: 1 },
          }
        : {
            translation: add(
              baseFrame.translation,
              rotateVector(baseFrame.rotation, scale(axis.direction, delta)),
            ),
            rotation: normalize(baseFrame.rotation),
            scale: { x: 1, y: 1, z: 1 },
          };
    latestFrames.set(linkId, { parent, coordinate: current, x, y, frame: result });
    cache.set(linkId, result);
    return result;
  }
}

const EMPTY_LAWS: readonly number[] = [];
const LAW_PLAN_CACHE_LIMIT: number = 64;

/** The coordinates of a ball, in the order of the axes of its product. */
const BALL_AXES: readonly ["x", "y", "twist"] = ["x", "y", "twist"];

/** A ball joint with the keys of its coordinates. */
interface IBall {
  readonly motion: IAutoMovieRigJointBall;
  readonly keys: Readonly<Record<"x" | "y" | "twist", string>>;

  /** The other joints and channels that narrow its ranges. */
  readonly leaders: ReadonlySet<string>;

  /** Its turn and limits, made for the first pose that asks. */
  prepared: IPartBall | undefined;
}

function anyMoved(
  ancestors: readonly string[],
  moved: ReadonlySet<string> | null,
): boolean {
  if (moved === null) return false;
  for (let i: number = 0; i < ancestors.length; ++i) {
    if (moved.has(ancestors[i]!)) return true;
  }
  return false;
}

interface IPreparedLaw {
  readonly id: string;

  /** Least and greatest value that the law leaves its coordinate. */
  readonly evaluate: (
    read: (id: string) => number,
    readBefore?: (id: string) => number,
  ) => readonly [least: number, most: number];
}

/**
 * Whether every engagement condition of a latch holds at the supplied coordinate reader.
 *
 * Both endpoints belong to each declared interval, even for a single-value gate.
 * When `skipSelf` is true (evaluating the target pose after engagement at `from`),
 * conditions on `latch.locked` itself are already satisfied while `locked` is kept in place.
 */
function isLocked(
  latch: IAutoMovieGeometryPartCompiled.ILatch,
  read: (id: string) => number,
  skipSelf: boolean,
): boolean {
  if ("free" in latch) {
    const gate: number = read(latch.by);
    return gate < latch.free[0] || gate > latch.free[1];
  }
  if (!skipSelf || latch.by !== latch.locked) {
    const gate: number = read(latch.by);
    if (!(gate >= latch.engaged[0] && gate <= latch.engaged[1])) return false;
  }
  if (latch.also !== undefined) {
    for (let i: number = 0; i < latch.also.length; ++i) {
      const cond: IAutoMovieGeometryPartCompiled.ILatchCondition = latch.also[i]!;
      if (skipSelf && cond.by === latch.locked) continue;
      const gate: number = read(cond.by);
      if (!(gate >= cond.range[0] && gate <= cond.range[1])) return false;
    }
  }
  return true;
}

/** A latch that is shut, and the value that it keeps. */
interface ILock {
  readonly latch: IAutoMovieGeometryPartCompiled.ILatch;
  readonly present: number;
}

/** Whether a coordinate misses its value by no more than rounding, a share of that value or of 1. */
function isRounding(asked: number, value: number): boolean {
  return Math.abs(value - asked) <= ROUNDING * Math.max(1, Math.abs(value));
}

const ROUNDING: number = 1e-12;

function prepareLaw(law: IAutoMovieGeometryPartCompiled.ILaw): IPreparedLaw {
  const readers: readonly ((read: (id: string) => number) => number)[] =
    law.terms.map((term) => {
      const base: (x: number) => number =
        term.type === "ratio"
          ? (x: number): number => x * term.ratio
          : prepareTableReader(term.table, term.repeats === true);
      return (read: (id: string) => number): number => {
        const val: number = base(read(term.id));
        return term.times === undefined ? val : val * read(term.times);
      };
    });
  const [least, most]: readonly [number | null, number | null] = law.slack ??
    [0, 0];
  const pitch: number | undefined =
    law.pitch !== undefined && law.pitch > 0 ? law.pitch : undefined;
  return {
    id: law.id,
    evaluate: (
      read: (id: string) => number,
      readBefore?: (id: string) => number,
    ): readonly [number, number] => {
      let sum: number = 0;
      for (const readTerm of readers) sum += readTerm(read);
      if (pitch !== undefined && readBefore !== undefined) {
        let prevSum: number = 0;
        for (const readTerm of readers) prevSum += readTerm(readBefore);
        const prevVal: number = readBefore(law.id);
        if (least !== null && most === null) {
          const prevFloor: number = prevSum + least;
          const eps: number = ROUNDING * Math.max(pitch, Math.abs(prevVal), Math.abs(prevFloor));
          const teeth: number = Math.floor((prevVal - prevFloor + eps) / pitch);
          return [Math.max(prevVal, sum + least + teeth * pitch), Infinity];
        }
        if (least === null && most !== null) {
          const prevCeil: number = prevSum + most;
          const eps: number = ROUNDING * Math.max(pitch, Math.abs(prevVal), Math.abs(prevCeil));
          const teeth: number = Math.floor((prevCeil - prevVal + eps) / pitch);
          return [-Infinity, Math.min(prevVal, sum + most - teeth * pitch)];
        }
      }
      return [
        least === null ? -Infinity : sum + least,
        most === null ? Infinity : sum + most,
      ];
    },
  };
}

function prepareTableReader(
  table: readonly IAutoMovieGeometryPartCompiled.ILawRow[],
  repeats: boolean,
): (x: number) => number {
  const xs: readonly number[] = table.map((r) => r.leader);
  const ys: readonly number[] = table.map((r) => r.follower);
  if (repeats) return prepareRepeatCoupling(xs, ys);
  const interp = prepareInterpolateCoupling(xs, ys);
  const low: number = xs[0]!;
  const high: number = xs.at(-1)!;
  return (x: number): number => interp(Math.max(low, Math.min(high, x)));
}

function invertRigid(frame: IAutoMovieTransform): IAutoMovieTransform {
  const r = frame.rotation;
  const invRot = { x: -r.x, y: -r.y, z: -r.z, w: r.w };
  const t = rotateVector(invRot, frame.translation);
  return {
    translation: { x: -t.x, y: -t.y, z: -t.z },
    rotation: invRot,
    scale: { x: 1, y: 1, z: 1 },
  };
}
