import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigBend,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { solveAxisAngles } from "../clip-fitting/solveAxisAngles";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { placeFrame } from "../frame-reading/placeFrame";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseProblem } from "./IPoseProblem";
import { SMALL } from "./SMALL";
import { bendDirection } from "./bendDirection";
import { findBlocked } from "./findBlocked";
import { hingeTurn } from "./hingeTurn";
import { holdTarget } from "./holdTarget";
import { movePose } from "./movePose";
import { softminReach } from "./softminReach";
import { swivelAway } from "./swivelAway";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const DEG_PER_RAD: number = 180 / Math.PI;
const RAD_PER_DEG: number = Math.PI / 180;
/**
 * Start the search by placing a free root and folding the chains that reach from it.
 *
 * Translate toward the requested root position before measuring reach. A pin can already
 * be met but need a bend once the root moves. Only unstated freedoms may move, and beside them the
 * chains at their full length that have to get shorter and can bend to one side alone. Such a chain has
 * no other posture that the search could lose.
 *
 * A link that stays in the world is a target like a stated one. An addition states the place of a root that it moves, so
 * the chains fold below that place. The other frame of a closed loop moves along, so its chains are no targets.
 *
 * A fold that leaves a limb inside a solid which it is kept apart from is turned around the line of its ends, where its
 * first joint turns every way, being a ball or three perpendicular hinges, and that clears it. Where it cannot turn so,
 * or the turn does not clear it, the chain bends to its other side where the range of the bend allows that.
 *
 * @reference [ajian-motion](https://github.com/Ajian-Motion/ajian-motion): smooth reach-ceiling clamping.
 */
export function warmPose(
  problem: IPoseProblem,
  pose: IAutoMovieResolvedPose,
  measured?: IMeasuringScene,
): IAutoMovieResolvedPose | null {
  const { ground, statements, additions, joints, bodies, freedoms } = problem;
  const wishes: readonly number[] = [...statements, ...additions];
  if (bodies.length === 0 || wishes.length === 0) return null;

  let swept: IMeasuringScene | null = measured?.pose === pose ? measured : null;
  /** The pose as it stands, swept once a place is asked. */
  const standing = (): IMeasuringScene => (swept ??=
    sweepScene(ground, pose, []));
  const rootShifts: Map<number, IAutoMovieVector3> = new Map();
  const holders: Map<number, Set<number>> = new Map();
  /** Bodies whose root an addition moves, so that its place is stated and the chains have to follow. */
  const added: Set<number> = new Set();
  const targetsByBody: Map<number, IChainTarget[]> = new Map();
  const bodyByStaging: Map<number, number> = new Map(
    bodies.map((one, index) => [one.body, index]),
  );

  /** Whether any unknown root or ancestor joint moves this fixed frame. */
  const frameMoves = (fixed: IAutoMovieResolvedFrameFixed): boolean => {
    const bodyPlace: number | undefined = bodyByStaging.get(fixed.body);
    if (bodyPlace === undefined) return false;
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    if (own.root) return true;
    for (
      let link: number = fixed.link;
      link > 0;
      link = own.rig.links[link]!.parent
    ) {
      const info = own.rig.links[link]!;
      for (let offset: number = 0; offset < info.count; ++offset)
        if (own.columns[info.first + offset]! >= 0) return true;
    }
    return false;
  };

  // A declared bend can approach another branch on the same body.
  // Its two moving links must not carry the reference site. Common
  // ancestors carry both sides, so this start need not turn them.
  const bendsApart = (tip: IAutoMovieResolvedFrameFixed, other: IAutoMovieResolvedFrameFixed): boolean => {
    const index = bodyByStaging.get(tip.body);
    if (index === undefined || other.body !== tip.body) return false;
    const { rig, root } = bodies[index]!;
    if (root) return false;
    const end = rig.ends.find(({ site }) => site === tip.site)
      ?? rig.ends.find(({ site }) => rig.sites[site]!.link === tip.link);
    if (!end || end.bend < 0) return false;
    const upper = rig.links[end.bend]!.parent;
    return upper > 0 && (other.link < upper || other.link > rig.links[upper]!.last);
  };

  // Gather position targets whose reference is stationary during the fold.
  for (const number of [...wishes, ...joints.map((one) => one.number)]) {
    const asks = ground.asks.get(number);
    if (!asks) continue;
    for (const ask of asks) {
      let frame: IAutoMovieResolvedFrameFixed;
      let targetWorld: IAutoMovieVector3;
      let attitude: IAutoMovieQuaternion | null = null;
      if (
        ask.type === "place" &&
        ask.shift &&
        ask.kept !== true &&
        ask.frame.type === "fixed"
      ) {
        if (!frameMoves(ask.frame)) continue;
        if (ask.in.type === "fixed" && frameMoves(ask.in)) continue;
        const placedIn = placeFrame(standing().placing, ask.in);
        if (!placedIn.success) continue;
        frame = ask.frame;
        targetWorld = AutoMovieGeometryVector3.add(
          placedIn.value.at.position,
          AutoMovieGeometryQuaternion.rotateVector(placedIn.value.at.rotation, ask.at.position),
        );
      } else if (ask.type === "hold") {
        const aMoves: boolean = ask.a.type === "fixed" && frameMoves(ask.a);
        const bMoves: boolean = ask.b.type === "fixed" && frameMoves(ask.b);
        if (!aMoves && !bMoves) continue;
        let foldB = bMoves;
        if (aMoves && bMoves) {
          if (ask.a.type !== "fixed" || ask.b.type !== "fixed" || ask.surfaces !== null) continue;
          // Two moving chains need the same reference during a transfer.
          // Remember only positional holds on a rigid load, never a turn alone.
          if (ask.a.body !== ask.b.body && (ask.a.link === 0) !== (ask.b.link === 0) &&
              ask.directions[0] && ask.directions[1] && ask.directions[2]) {
            const load = ask.a.link === 0 ? ask.a : ask.b;
            const hand = load === ask.a ? ask.b : ask.a;
            const index = bodyByStaging.get(load.body)!;
            const own = bodies[index]!;
            if (own.root && own.rig.coordinates.length === 0 &&
                !bodies[bodyByStaging.get(hand.body)!]!.root) {
              const set = holders.get(index) ?? new Set<number>();
              set.add(hand.body);
              holders.set(index, set);
            }
          }
          const foldA = bendsApart(ask.a, ask.b);
          foldB = bendsApart(ask.b, ask.a);
          if (foldA === foldB) continue;
        }
        const moving = foldB ? ask.b : ask.a;
        const target = holdTarget(standing(), ask, foldB ? "b" : "a");
        if (moving.type !== "fixed" || target === null) continue;
        frame = moving;
        ({ position: targetWorld, rotation: attitude } = target);
      } else continue;
      const bodyPlace: number = bodyByStaging.get(frame.body)!;
      const own: IPoseProblem.IBody = bodies[bodyPlace]!;
      if (frame.link === 0 && own.root) {
        const placed = placeFrame(standing().placing, frame);
        if (placed.success && !rootShifts.has(bodyPlace)) {
          rootShifts.set(
            bodyPlace,
            AutoMovieGeometryVector3.subtract(targetWorld, placed.value.at.position),
          );
          if (additions.includes(number)) added.add(bodyPlace);
        }
        continue;
      }
      const exactSiteIndex: number =
        frame.site >= 0
          ? own.rig.ends.findIndex(({ site }) => frame.site === site)
          : -1;
      const endIndex: number =
        exactSiteIndex >= 0
          ? exactSiteIndex
          : own.rig.ends.findIndex(
              ({ site }) => own.rig.sites[site]!.link === frame.link,
            );
      const end: IAutoMovieResolvedRig.IEnd | undefined = own.rig.ends[endIndex];
      const [links, bend]: readonly [readonly number[], number] = end === undefined
        ? [chainOf(own.rig, frame.link), -1]
        : [[...end.links], end.bend];
      const list: IChainTarget[] = targetsByBody.get(bodyPlace) ?? [];
      if (
        links.length > 0 &&
        !list.some((one) => one.links.at(-1) === links.at(-1))
      ) {
        list.push({
          links,
          bend,
          declared: end !== undefined,
          frame,
          world: targetWorld,
          attitude,
          tolerance: ask.tolerance.distance,
          rule: endIndex >= 0 ? own.rig.rig.ends?.[endIndex]?.bend ?? null : null,
          fromLink: endIndex >= 0 ? own.rig.ends[endIndex]!.from : links[0]!,
        });
        targetsByBody.set(bodyPlace, list);
      }
    }
  }
  // A rigid load has no chain of its own. Try its requested translation
  // before the two chains compete for it. The ordinary search remeasures
  // both holds and restores stronger ranks before accepting this pose.
  for (const [index, hands] of holders) {
    const shift = rootShifts.get(index);
    if (hands.size < 2 || !shift || added.has(index) ||
        problem.speeds.length > 0 || problem.masses.length > 0) continue;
    if (AutoMovieGeometryVector3.length(shift) === 0) continue;
    const { first } = bodies[index]!;
    if (freedoms[first]!.habit && freedoms[first + 1]!.habit && freedoms[first + 2]!.habit)
      targetsByBody.set(index, []);
  }
  if (targetsByBody.size === 0) return null;

  const scene: IMeasuringScene = standing();
  const step: Float64Array = new Float64Array(freedoms.length);
  let changed: boolean = false;
  /** Whether a root has gone where an addition states it. The slopes tell that too, so it counts only with a chain that folds. */
  let moved: boolean = false;

  // Step 1: Softmin multi-limb reach-ceiling root shift (carrier-tilt / reach sharing).
  for (const [bodyPlace, targets] of targetsByBody) {
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    if (!own.root) continue;
    const rootShiftHabit: boolean =
      freedoms[own.first]!.habit &&
      freedoms[own.first + 1]!.habit &&
      freedoms[own.first + 2]!.habit;
    const requested: IAutoMovieVector3 = rootShifts.get(bodyPlace) ?? ORIGIN;
    if (
      (added.has(bodyPlace) ||
      (rootShiftHabit &&
      !targets.some((
      { declared },
    ) => declared))) &&
      AutoMovieGeometryVector3.length(requested) > 0
    ) {
      [
        step[own.first],
        step[own.first + 1],
        step[own.first + 2],
      ] = [requested.x, requested.y, requested.z];
      moved = true;
      if (targets.length === 0) changed = true;
      continue;
    }
    if (!rootShiftHabit) continue;
    const swept = scene.placing.links[own.body];
    const bodyPose = pose.bodies.find((one) => one.body === own.body);
    if (!swept || !bodyPose) continue;
    let shiftX: number = 0;
    let shiftY: number = 0;
    let shiftZ: number = 0;
    let excessCount: number = 0;
    for (const { links, declared, frame, world } of targets) {
      if (!declared) continue;
      const baseLink: number = links[0]!;
      const baseFrame = frameOfLink(swept.frames, baseLink);
      const boundReach = problem.props.boundReach ??
        AutoMovieKinematicsReach.bound;
      const bound = boundReach({
        rig: own.rig,
        from: {
          link: baseLink,
          transform: { position: ORIGIN, rotation: IDENTITY },
        },
        to: { link: frame.link, transform: frame.transform },
        free: null,
        values: bodyPose.values,
      }).value;
      if (bound === null) continue;
      const maxReach: number = bound.most;
      // Ignore degenerate chains shorter than 1e-6 m (numerical floor well below any physical rig segment).
      // A chain with an unlimited slide has no greatest reach.
      if (maxReach <= 1e-6 || maxReach === Infinity) continue;
      const diff: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        world,
        AutoMovieGeometryVector3.add(baseFrame.position, requested),
      );
      const dist: number = AutoMovieGeometryVector3.length(diff);
      if (dist <= maxReach || dist === Infinity) continue;
      const allowed: number = softminReach(dist, maxReach);
      // Warm-start root pull activates only when reach excess exceeds 1e-4 m (scaled well below meter-scale reach) and dist > 1e-9 m avoids 0/0 normalization.
      if (dist > allowed + 1e-4 && dist > 1e-9) {
        const pull: number = (dist - allowed) / dist;
        shiftX += diff.x * pull;
        shiftY += diff.y * pull;
        shiftZ += diff.z * pull;
        ++excessCount;
      }
    }
    const divisor: number = Math.max(1, excessCount);
    step[own.first] = requested.x + shiftX / divisor;
    step[own.first + 1] = requested.y + shiftY / divisor;
    step[own.first + 2] = requested.z + shiftZ / divisor;
    if (excessCount > 0 || AutoMovieGeometryVector3.length(requested) > 0) changed = true;
  }

  const currentPose: IAutoMovieResolvedPose = changed || moved
    ? movePose(problem, pose, step)
    : pose;
  const afterRootScene = changed || moved
    ? sweepScene(ground, currentPose, [])
    : scene;

  // Step 2: Closed-form 2-link analytical IK warm-start (planar or spherical+hinge).
  const ikStep: Float64Array = new Float64Array(freedoms.length);
  let ikChanged: boolean = false;
  for (const [bodyPlace, targets] of targetsByBody) {
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    const swept = afterRootScene.placing.links[own.body];
    const bodyPose = currentPose.bodies.find((one) => one.body === own.body);
    if (!swept || !bodyPose) continue;
    for (const target of targets) {
      if (
        solveTwoLinkChain(
          own,
          freedoms,
          target,
          swept.frames,
          bodyPose.values,
          ikStep,
        )
      )
        ikChanged = true;
    }
  }
  if (!changed && !ikChanged) return null;
  return ikChanged ? swivelClear(movePose(problem, currentPose, ikStep)) : currentPose;

  /**
   * A fold that keeps the swing of the chain can put it into a solid that a statement keeps it apart
   * from. With both ends held the bend runs on a circle, so the chain is turned around that line to the
   * far side of the solid. A chain whose first joint cannot turn so has two places of that circle left,
   * on the two sides of the line, and tries the other one. A seed is kept only where the limb then stands
   * less deep and its end stays as near its place. Otherwise, also where a distance cannot be read, the
   * search starts from the plain fold and corrects all of it.
   */
  function swivelClear(folded: IAutoMovieResolvedPose): IAutoMovieResolvedPose {
    const solids = problem.props.solids;
    if (solids === null) return folded;
    let kept: IAutoMovieResolvedPose = folded;
    let step: Float64Array = ikStep;
    let scene: IMeasuringScene = sweepScene(ground, folded, []);
    for (const [bodyPlace, targets] of targetsByBody) {
      const own: IPoseProblem.IBody = bodies[bodyPlace]!;
      const bodyPose = currentPose.bodies.find((one) => one.body === own.body);
      if (!bodyPose) continue;
      for (const target of targets) {
        const { links, bend, frame, world, tolerance } = target;
        if (links.length < 2) continue;
        const hinge: number = bend >= 0 ? bend : links[1]!;
        const upper: number = own.rig.links[hinge]!.parent;
        if (upper <= 0) continue;
        const blocked = findBlocked(solids, scene, own.body, upper);
        if (blocked === null || blocked.from === null) continue;
        const before: Float64Array = scene.placing.links[own.body]!.frames;
        const angle: number | null = swivelAway(
          frameOfLink(before, upper).position,
          frameOfLink(before, hinge).position,
          world,
          blocked.from,
        );
        const off = (frames: Float64Array): number => {
          const { position, rotation } = frameOfLink(frames, frame.link);
          return AutoMovieGeometryVector3.distance(
            AutoMovieGeometryVector3.add(position, AutoMovieGeometryQuaternion.rotateVector(rotation, frame.transform.position)),
            world,
          );
        };
        // The turn about the line comes first, because it keeps the side of the bend.
        const seeds: (readonly [swivel: number, mirrored: boolean])[] = angle === null
          ? [[0, true]]
          : [[angle, false], [0, true]];
        for (const [swivel, mirrored] of seeds) {
          const turned: Float64Array = step.slice();
          if (!solveTwoLinkChain(own, freedoms, target, afterRootScene.placing.links[own.body]!.frames, bodyPose.values, turned, swivel, mirrored))
            continue;
          const candidate: IAutoMovieResolvedPose = movePose(problem, currentPose, turned);
          const after: IMeasuringScene = sweepScene(ground, candidate, []);
          const still = findBlocked(solids, after, own.body, upper);
          if (still === null || still.depth >= blocked.depth) continue;
          if (off(after.placing.links[own.body]!.frames) > off(before) + tolerance) continue;
          kept = candidate;
          step = turned;
          scene = after;
          break;
        }
      }
    }
    return kept;
  }
}

const PARALLEL_DOT: number = 0.99;

interface ITurn {
  readonly coord: number;
  readonly unknown: number;
  readonly direction: IAutoMovieVector3;
}

interface IChainTarget {
  /** Links from the first joint of the chain to its end. */
  readonly links: readonly number[];

  /** The link that bends, or -1 where nobody states it. */
  readonly bend: number;

  /** Whether the rig declares this chain. The others are folded only at their full length. */
  readonly declared: boolean;

  readonly frame: IAutoMovieResolvedFrameFixed;
  readonly world: IAutoMovieVector3;

  /** The attitude that the frame has to have in the world, or `null` where some of it is open. */
  readonly attitude: IAutoMovieQuaternion | null;
  readonly tolerance: number;

  /** The declared rule for the chain's free bend, or `null` where the rig states none. */
  readonly rule: IAutoMovieRigBend | null;

  /** Number of the link at which the chain begins, in whose axes the rule is stated. */
  readonly fromLink: number;
}

/** The links between a root and a link that have a joint which moves, the first one in front. */
function chainOf(rig: IAutoMovieResolvedRig, link: number): readonly number[] {
  const links: number[] = [];
  for (let one: number = link; one > 0; one = rig.links[one]!.parent)
    if (rig.links[one]!.count > 0) links.unshift(one);
  return links;
}

/**
 * The sign of a hinge turn whose fold puts the joint on the declared bend side, or 0 when
 * the rule is absent or says nothing across the line from the chain's root to its site.
 */
function declaredBendSide(
  frames: Float64Array,
  sitePos: IAutoMovieVector3,
  rootLink: number,
  fromLink: number,
  rule: IAutoMovieRigBend | null,
  hingeAxisWorld: IAutoMovieVector3,
  lowerVec: IAutoMovieVector3,
): number {
  if (rule === null) return 0;
  const { cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const root = frameOfLink(frames, rootLink);
  const from = frameOfLink(frames, fromLink);
  const line = subtract(sitePos, root.position);
  const far = length(line);
  if (far <= 1e-9) return 0;
  const place = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(from.rotation),
    subtract(sitePos, from.position),
  );
  const wanted = bendDirection(rule, from.rotation, place, null);
  const along = scale(line, 1 / far);
  const square = subtract(wanted, scale(along, dot(along, wanted)));
  if (length(square) <= 1e-9) return 0;
  const side = dot(cross(hingeAxisWorld, lowerVec), square);
  return side > 0 ? 1 : side < 0 ? -1 : 0;
}

/**
 * Fold a two-link chain within its hinge room and align the resulting reach to the target.
 * Classifies the chain strictly from joint axes and segment offsets (zero joint names).
 */
function solveTwoLinkChain(
  own: IPoseProblem.IBody,
  freedoms: readonly IPoseProblem.IFreedom[],
  { links, bend, declared, frame, world: targetWorld, attitude, tolerance, rule, fromLink }: IChainTarget,
  frames: Float64Array,
  values: Float64Array,
  outStep: Float64Array,
  /** Radians by which the folded chain turns about the line to its place, where its first joint turns every way. */
  swivel: number = 0,
  /** Whether the joint bends to the other side than the plain fold. */
  mirrored: boolean = false,
): boolean {
  const { rig, columns } = own;
  if (links.length < 2) return false;
  const hingeLink: number = bend >= 0 ? bend : links[1]!;
  if (!links.includes(hingeLink)) return false;
  const hingeInfo = rig.links[hingeLink]!;
  const upperLink: number =
    hingeInfo.parent >= 0 ? hingeInfo.parent : links[0]!;
  if (hingeLink <= upperLink || upperLink < 0) return false;

  const upperInfo = rig.links[upperLink]!;
  const upperJoint: IAutoMovieRigJoint | undefined =
    upperInfo.joint >= 0 ? rig.rig.joints![upperInfo.joint] : undefined;
  const isBallUpper: boolean =
    upperJoint !== undefined &&
    upperJoint.motion.type === "ball" &&
    upperInfo.parent >= 0;
  // A point alone leaves the bend plane free. Keep its declared direction
  // instead of choosing an axial twist from the shortest rotation to the point,
  // unless a turn about the line to the point is asked to clear a solid.
  const axesUpper: IOrthoAxes | null =
    (attitude !== null || swivel !== 0) && !isBallUpper && upperInfo.parent >= 0
      ? orthoAxesOf(rig, upperLink, columns, 3)
      : null;
  const isSphericalUpper: boolean = isBallUpper || axesUpper !== null;

  // Behind the bend one more joint keeps the attitude of the end. A longer chain folds in more than one way.
  if (
    links.length > 2 &&
    ((bend < 0 &&
    (declared ||
    links.length > 3)) ||
    !links.includes(upperLink))
  )
    return false;

  // With a parallel turn beyond the bend, solve to its pivot and undo the net
  // rotation there. Every point carried farther down then translates together.
  // For a 3-orthogonal-axis upper joint with a requested attitude and an orthogonal
  // distal joint directly below the bend, also solve to the distal pivot and align
  // the distal joint analytically.
  let distal: number = -1;
  let distalAxes: IOrthoAxes | null = null;
  if (!isBallUpper) {
    for (
      let link: number = frame.link;
      link > hingeLink;
      link = rig.links[link]!.parent
    )
      distal = link;
    if (axesUpper !== null) {
      if (
        distal >= 0 &&
        attitude !== null &&
        rig.links[distal]!.parent === hingeLink
      ) {
        distalAxes = orthoAxesOf(rig, distal, columns, 1);
        if (distalAxes === null) distal = -1;
      } else {
        distal = -1;
      }
    } else if (distal >= 0 && rig.links[distal]!.parent !== hingeLink) {
      return false;
    }
  }

  const upperWorld = frameOfLink(frames, upperLink);
  const hingeWorld = frameOfLink(frames, hingeLink);
  const siteWorld = frameOfLink(frames, frame.link);
  const at: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    siteWorld.position,
    AutoMovieGeometryQuaternion.rotateVector(siteWorld.rotation, frame.transform.position),
  );
  if (AutoMovieGeometryVector3.distance(at, targetWorld) <= tolerance) return false;
  const sitePos: IAutoMovieVector3 = distal < 0
    ? at
    : frameOfLink(frames, distal).position;
  // A chain of a stated posture that is bent already stays on its side, and its end takes the attitude that is asked.
  // A free root takes a part of the way, so each chain alone would go too far.
  const isPosed: boolean = !own.root && [hingeLink, upperLink].every((link) => {
    const { first, count } = rig.links[link]!;
    const own: readonly number[] = Array.from(columns.subarray(first, first + count)).filter((
      unknown,
    ) => unknown >= 0);
    return own.length > 0 && own.every((unknown) => !freedoms[unknown]!.habit);
  });
  const back: IAutoMovieQuaternion =
    distal < 0 || attitude === null || (!isPosed && axesUpper === null)
      ? IDENTITY
      : AutoMovieGeometryQuaternion.multiply(
          attitude,
          AutoMovieGeometryQuaternion.inverse(AutoMovieGeometryQuaternion.multiply(siteWorld.rotation, frame.transform.rotation)),
        );
  const wanted: IAutoMovieVector3 = distal < 0
    ? targetWorld
    : AutoMovieGeometryVector3.add(targetWorld, AutoMovieGeometryQuaternion.rotateVector(back, AutoMovieGeometryVector3.subtract(sitePos, at)));
  const upperVec: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(hingeWorld.position, upperWorld.position);
  const lowerVec: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(sitePos, hingeWorld.position);
  const l1: number = AutoMovieGeometryVector3.length(upperVec);
  const l2: number = AutoMovieGeometryVector3.length(lowerVec);
  if (l1 === 0 || l2 === 0) return false;
  const toTarget: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(wanted, upperWorld.position);
  const rawDist: number = AutoMovieGeometryVector3.length(toTarget);
  const maxReach: number = l1 + l2;
  const curDist: number = AutoMovieGeometryVector3.distance(sitePos, upperWorld.position);
  // At its full length no slope shows a chain how it gets shorter.
  const stretched: boolean = maxReach - curDist <= tolerance &&
    rawDist < curDist;
  const isBent: boolean = isPosed && !isBallUpper && !stretched && rawDist <= maxReach && rawDist >= Math.abs(l1 - l2) &&
    (distal < 0 || attitude !== null);
  if (!declared && !stretched && !isBent) return false;

  // A joint can have several intrinsic axes. Each earlier turn carries the next axis.
  const turnsOf = (link: number): readonly ITurn[] => {
    const info = rig.links[link]!;
    if (info.joint < 0) return [];
    const joint: IAutoMovieRigJoint = rig.rig.joints![info.joint]!;
    if (joint.motion.type !== "axes") return [];
    let rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      frameOfLink(frames, info.parent).rotation,
      joint.frame.rotation,
    );
    const turns: ITurn[] = [];
    for (const [index, axis] of joint.motion.axes.entries()) {
      if (axis.motion !== "turn") continue;
      const coord: number = info.first + index;
      const unknown: number = columns[coord]!;
      if (unknown >= 0 && (stretched || isBent || freedoms[unknown]!.habit))
        turns.push({ coord, unknown, direction: AutoMovieGeometryQuaternion.rotateVector(rotation, axis.direction) });
      rotation = AutoMovieGeometryQuaternion.multiply(rotation, AutoMovieGeometryQuaternion.fromAxisAngleVector(
        AutoMovieGeometryVector3.scale(axis.direction, values[coord]! * RAD_PER_DEG),
      ));
    }
    return turns;
  };
  const turnOf = (link: number, parallel: IAutoMovieVector3 | null): ITurn | null => {
    let best: ITurn | null = null;
    let leverage: number = 0;
    for (const one of turnsOf(link)) {
      const arm: number = parallel === null
        ? AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(one.direction, lowerVec))
        : Math.abs(AutoMovieGeometryVector3.dot(one.direction, parallel));
      if (arm > leverage && (parallel === null || arm >= PARALLEL_DOT)) {
        best = one;
        leverage = arm;
      }
    }
    return best;
  };
  const hinge: ITurn | null = turnOf(hingeLink, null);
  if (hinge === null) return false;
  const { coord: hingeCoord, unknown: hingeUnknown, direction: hingeAxisWorld } = hinge;
  const upper: ITurn | null = isSphericalUpper
    ? null
    : turnOf(upperLink, hingeAxisWorld);
  const counter: ITurn | null =
    distal < 0 || axesUpper !== null ? null : turnOf(distal, hingeAxisWorld);
  if (!isSphericalUpper && (upper === null || (distal >= 0 && counter === null)))
    return false;
  if (upper !== null) {
    const outOfPlane: number = AutoMovieGeometryVector3.dot(
      AutoMovieGeometryVector3.subtract(wanted, sitePos),
      upper.direction,
    );
    // A swing out of the plane changes no length. So a stretched chain folds as well where another turn of its
    // first joint takes the end there within a radian, and that turn is left to the search.
    if (
      Math.abs(outOfPlane) > tolerance &&
      !(stretched && turnsOf(upperLink).some(({ direction }) =>
        Math.abs(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(direction, AutoMovieGeometryVector3.subtract(sitePos, upperWorld.position)), upper.direction)) >= Math.abs(outOfPlane)))
    )
      return false;
    // Away from extension the bend already has leverage. Let the ranked solve
    // choose the distal attitude instead of imposing a translation on the chain.
    if (counter !== null && !stretched && !isBent) return false;
  }
  // A turn of the end out of the plane of the chain is none of its three turns.
  const spin: number = 2 *
    AutoMovieGeometryMath.atan2((back.w < 0 ? -1 : 1) * AutoMovieGeometryVector3.dot(back, hingeAxisWorld), Math.abs(back.w));
  if (!isSphericalUpper && AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(back, hingeAxisWorld)) > 1 - PARALLEL_DOT)
    return false;
  // Keep an interior request exact, especially when another rank already pins the end.
  const targetDist: number = isBent
    ? rawDist
    : rawDist < curDist
      ? Math.max(Math.abs(l1 - l2), rawDist)
      : softminReach(rawDist, maxReach);

  const room = AutoMovieGeometryRigRoomOperations.roomOf(rig, hingeCoord, values);
  const current: number = values[hingeCoord]!;
  // The lower radius is fixed at a rigid end or a counterturn's pivot.
  // An open distal joint can change it in the same step as the bend.
  let rigid: boolean = true;
  if (counter === null && distalAxes === null) {
    for (
      let link: number = frame.link;
      link > hingeLink;
      link = rig.links[link]!.parent
    ) {
      const info = rig.links[link]!;
      for (let offset: number = 0; offset < info.count; ++offset)
        if (columns[info.first + offset]! >= 0) rigid = false;
      if (!rigid) break;
    }
  }
  const [least, most] = [
    (room.least - current) * RAD_PER_DEG,
    (room.most - current) * RAD_PER_DEG,
  ];
  const posed: boolean = !freedoms[hingeUnknown]!.habit;
  if (posed && !rigid) return false;
  let appliedHingeRad: number;
  if (rigid) {
    appliedHingeRad =
      hingeTurn(upperVec, lowerVec, hingeAxisWorld, l1, l2, targetDist, least, most, tolerance, isBent);
    // A chain that begins at a stated posture is folded only where its range or its own bend leaves it one side.
    if (posed && !isBent) {
      const straight: number = hingeTurn(
        upperVec,
        lowerVec,
        hingeAxisWorld,
        l1,
        l2,
        maxReach,
        -Math.PI,
        Math.PI,
        0,
      );
      // Within the tolerance of its full length a chain can be bent by several degrees, and that tells its side too.
      const kept: number = Math.abs(straight) > SMALL
        ? hingeTurn(upperVec, lowerVec, hingeAxisWorld, l1, l2, targetDist, least, most, tolerance, true)
        : 0;
      const other: number = 2 * straight - appliedHingeRad;
      if (kept !== 0) appliedHingeRad = kept;
      else if (other >= least && other <= most) {
        // Both sides reach the target. The declared bend rule chooses the side.
        const side: number = declaredBendSide(frames, sitePos, links[0]!, fromLink, rule, hingeAxisWorld, lowerVec);
        if (side === 0) return false;
        if (appliedHingeRad * side >= 0) {
          if (other * side < 0) appliedHingeRad = other;
          else return false;
        }
      }
    }
  } else {
    // Start a compound chain with its local change in interior angle. A turn
    // about a nearly axial joint can sweep a full circle for negligible gain.
    const cosine: number = (l1 * l1 + l2 * l2 -
      targetDist * targetDist) /
      (2 *
      l1 *
      l2);
    const interior: number = AutoMovieGeometryVector3.dot(
      AutoMovieGeometryVector3.scale(upperVec, -1 / l1),
      AutoMovieGeometryVector3.scale(lowerVec, 1 / l2),
    );
    const delta: number = AutoMovieGeometryMath.acos(Math.min(1, Math.max(-1, interior))) -
      AutoMovieGeometryMath.acos(Math.min(1, Math.max(-1, cosine)));
    const slope: number = 2 *
      AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.add(upperVec, lowerVec), AutoMovieGeometryVector3.cross(hingeAxisWorld, lowerVec));
    // A room open at either end has no midpoint. Keep the positive tie
    // direction there, even when the pose has already turned several times.
    const forward: boolean = room.least === -Infinity || room.most === Infinity ||
      0.5 * (room.least + room.most) >= current;
    // Below a relative squared-distance slope of 1e-9, turn into available room.
    const change: number = Math.abs(slope) > 1e-9 * maxReach * maxReach
      ? slope > 0
        ? -delta
        : delta
      : forward
        ? Math.abs(delta)
        : -Math.abs(delta);
    const desired: number = Math.min(
      room.most,
      Math.max(room.least, current + change * DEG_PER_RAD),
    );
    appliedHingeRad = (desired - current) / DEG_PER_RAD;
  }
  if (mirrored) {
    // The other side lies as far beyond the straight angle. Clearing a solid may take it
    // where the joint's room allows it.
    const straight: number = hingeTurn(upperVec, lowerVec, hingeAxisWorld, l1, l2, maxReach, -Math.PI, Math.PI, 0);
    const other: number = 2 * straight - appliedHingeRad;
    if (Math.abs(other - appliedHingeRad) <= 1e-5 || other < least || other > most) return false;
    appliedHingeRad = other;
  }
  outStep[hingeUnknown] = appliedHingeRad;

  let movedRoot: boolean = false;
  const hingeRotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.fromAxisAngleVector(
    AutoMovieGeometryVector3.scale(hingeAxisWorld, appliedHingeRad),
  );
  const newEndVec: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    upperVec,
    AutoMovieGeometryQuaternion.rotateVector(hingeRotation, lowerVec),
  );

  if (upper !== null) {
    const turn = (axis: ITurn, angle: number): number => {
      const bounds = AutoMovieGeometryRigRoomOperations.roomOf(rig, axis.coord, values);
      const current: number = values[axis.coord]!;
      const desired: number = Math.min(
        bounds.most,
        Math.max(bounds.least, current + angle * DEG_PER_RAD),
      );
      const step: number = (desired - current) * RAD_PER_DEG;
      outStep[axis.unknown] = step;
      return step;
    };
    const normal: IAutoMovieVector3 = upper.direction;
    const inPlane = (v: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryVector3.subtract(
      v,
      AutoMovieGeometryVector3.scale(normal, AutoMovieGeometryVector3.dot(v, normal)),
    );
    const a: IAutoMovieVector3 = inPlane(newEndVec);
    const b: IAutoMovieVector3 = inPlane(toTarget);
    const angle: number = AutoMovieGeometryMath.atan2(AutoMovieGeometryVector3.dot(normal, AutoMovieGeometryVector3.cross(a, b)), AutoMovieGeometryVector3.dot(a, b));
    const applied: number = turn(upper, angle);
    movedRoot = applied !== 0;
    if (counter !== null) {
      const rotation: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.scale(normal, applied),
        AutoMovieGeometryVector3.scale(hingeAxisWorld, appliedHingeRad - spin),
      );
      turn(counter, -AutoMovieGeometryVector3.dot(rotation, counter.direction));
    }
  } else if (
    axesUpper !== null &&
    upperJoint !== undefined &&
    upperInfo.parent >= 0
  ) {
    const canMoveUpper: boolean = axesUpper.unknowns.every(
      (u) => stretched || isBent || freedoms[u]!.habit,
    );
    if (canMoveUpper) {
      let deltaWorld: IAutoMovieQuaternion | null = alignRotation(
        newEndVec,
        toTarget,
        hingeAxisWorld,
      );
      if (deltaWorld !== null) {
        const parentRot: IAutoMovieQuaternion = frameOfLink(
          frames,
          upperInfo.parent,
        ).rotation;
        const baseRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
          parentRot,
          upperJoint.frame.rotation,
        );
        // When a 2-axis distal joint has a full attitude target, its missing 3rd axis
        // is controlled by twisting the 3-DOF upper joint around the upper-to-distal line.
        // Solve the exact pole twist psi so distal axis 0 is perpendicular to wanted axis 1.
        if (
          distalAxes !== null &&
          distalAxes.coords.length === 2 &&
          distal >= 0 &&
          attitude !== null &&
          rawDist > 1e-6
        ) {
          const distalJoint: IAutoMovieRigJoint =
            rig.rig.joints![rig.links[distal]!.joint]!;
          const upperInv0: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(upperWorld.rotation);
          const hingeRel0: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
            upperInv0,
            hingeWorld.rotation,
          );
          const hingeAxisInUpper0: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
            upperInv0,
            hingeAxisWorld,
          );
          const upperRot0: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
            AutoMovieGeometryQuaternion.multiply(deltaWorld, upperWorld.rotation),
          );
          const hingeRot0: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
            AutoMovieGeometryQuaternion.multiply(
              upperRot0,
              AutoMovieGeometryQuaternion.multiply(
                AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(hingeAxisInUpper0, appliedHingeRad)),
                hingeRel0,
              ),
            ),
          );
          const distalWorld0 = frameOfLink(frames, distal);
          const siteInDistal0: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.inverse(distalWorld0.rotation),
            AutoMovieGeometryQuaternion.multiply(siteWorld.rotation, frame.transform.rotation),
          );
          const wantedDistal0: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
            attitude,
            AutoMovieGeometryQuaternion.inverse(siteInDistal0),
          );
          const aWorld: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
            AutoMovieGeometryQuaternion.multiply(hingeRot0, distalJoint.frame.rotation),
            distalAxes.axes[0]!,
          );
          const bWorld: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
            wantedDistal0,
            distalAxes.axes[1]!,
          );
          const poleAxis: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(toTarget, 1 / rawDist);
          const aPar: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(poleAxis, AutoMovieGeometryVector3.dot(poleAxis, aWorld));
          const aPerp: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(aWorld, aPar);
          const cTerm: number = AutoMovieGeometryVector3.dot(aPar, bWorld);
          const aTerm: number = AutoMovieGeometryVector3.dot(aPerp, bWorld);
          const bTerm: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(poleAxis, aPerp), bWorld);
          const radius: number = AutoMovieGeometryMath.hypot(aTerm, bTerm);
          if (radius > 1e-9) {
            const phi: number = AutoMovieGeometryMath.atan2(bTerm, aTerm);
            const delta: number = AutoMovieGeometryMath.acos(
              Math.min(1, Math.max(-1, -cTerm / radius)),
            );
            const wrapRad = (r: number): number =>
              ((((r + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
            const psi1: number = wrapRad(phi + delta);
            const psi2: number = wrapRad(phi - delta);
            const psi: number = Math.abs(psi1) <= Math.abs(psi2) ? psi1 : psi2;
            deltaWorld = AutoMovieGeometryQuaternion.normalize(
              AutoMovieGeometryQuaternion.multiply(
                AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(poleAxis, psi)),
                deltaWorld,
              ),
            );
          }
        }
        const localRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
          AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.inverse(baseRot),
            AutoMovieGeometryQuaternion.multiply(swivelled(deltaWorld), upperWorld.rotation),
          ),
        );
        const solvedDeg: readonly number[] = turnsNear(
          rig,
          axesUpper,
          localRot,
          values,
        );
        for (let k: number = 0; k < axesUpper.coords.length; ++k) {
          const coord: number = axesUpper.coords[k]!;
          const unknown: number = axesUpper.unknowns[k]!;
          const deltaRad: number = (solvedDeg[k]! - values[coord]!) * RAD_PER_DEG;
          outStep[unknown] = deltaRad;
          if (Math.abs(deltaRad) > 1e-5) movedRoot = true;
        }
        if (
          distalAxes !== null &&
          distal >= 0 &&
          attitude !== null &&
          distalAxes.unknowns.every(
            (u) => stretched || isBent || freedoms[u]!.habit,
          )
        ) {
          const distalJoint: IAutoMovieRigJoint =
            rig.rig.joints![rig.links[distal]!.joint]!;
          let newUpperRot: IAutoMovieQuaternion = baseRot;
          for (let k: number = 0; k < axesUpper.axes.length; ++k) {
            newUpperRot = AutoMovieGeometryQuaternion.multiply(
              newUpperRot,
              AutoMovieGeometryQuaternion.fromAxisAngleVector(
                AutoMovieGeometryVector3.scale(axesUpper.axes[k]!, solvedDeg[k]! * RAD_PER_DEG),
              ),
            );
          }
          newUpperRot = AutoMovieGeometryQuaternion.normalize(newUpperRot);
          const upperInv: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(upperWorld.rotation);
          const hingeRel: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
            upperInv,
            hingeWorld.rotation,
          );
          const hingeAxisInUpper: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
            upperInv,
            hingeAxisWorld,
          );
          const newHingeRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
            AutoMovieGeometryQuaternion.multiply(
              newUpperRot,
              AutoMovieGeometryQuaternion.multiply(
                AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(hingeAxisInUpper, appliedHingeRad)),
                hingeRel,
              ),
            ),
          );
          const distalWorld = frameOfLink(frames, distal);
          const siteInDistal: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.inverse(distalWorld.rotation),
            AutoMovieGeometryQuaternion.multiply(siteWorld.rotation, frame.transform.rotation),
          );
          const wantedDistalWorld: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
            attitude,
            AutoMovieGeometryQuaternion.inverse(siteInDistal),
          );
          const distalBaseRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
            newHingeRot,
            distalJoint.frame.rotation,
          );
          const distalLocalRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
            AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(distalBaseRot), wantedDistalWorld),
          );
          const distalDeg: readonly number[] = turnsNear(
            rig,
            distalAxes,
            distalLocalRot,
            values,
          );
          for (let k: number = 0; k < distalAxes.coords.length; ++k) {
            const coord: number = distalAxes.coords[k]!;
            const unknown: number = distalAxes.unknowns[k]!;
            const deltaRad: number = (distalDeg[k]! - values[coord]!) * RAD_PER_DEG;
            outStep[unknown] = deltaRad;
            if (Math.abs(deltaRad) > 1e-5) movedRoot = true;
          }
        }
      }
    }
  } else if (
    upperJoint !== undefined &&
    upperJoint.motion.type === "ball" &&
    upperInfo.parent >= 0
  ) {
    const xCoord: number = upperInfo.first;
    const yCoord: number = upperInfo.first + 1;
    const twistCoord: number = upperInfo.first + 2;
    const xUnknown: number = columns[xCoord]!;
    const yUnknown: number = columns[yCoord]!;
    const twistUnknown: number = columns[twistCoord]!;
    if (
      xUnknown >= 0 &&
      yUnknown >= 0 &&
      (stretched || (freedoms[xUnknown]!.habit && freedoms[yUnknown]!.habit))
    ) {
      const deltaWorld: IAutoMovieQuaternion | null = alignRotation(
        newEndVec,
        toTarget,
        hingeAxisWorld,
      );
      if (deltaWorld !== null) {
        const parentRot: IAutoMovieQuaternion = frameOfLink(
          frames,
          upperInfo.parent,
        ).rotation;
        const baseRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
          parentRot,
          upperJoint.frame.rotation,
        );
        const ball: IAutoMovieRigJointBall = upperJoint.motion;
        const { axis, side } = ball;
        const across: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(axis, side);
        const { swing, twist } = AutoMovieGeometryRotationOperations.prepareSplitSwingTwist(axis)(
          AutoMovieGeometryQuaternion.normalize(
            AutoMovieGeometryQuaternion.multiply(
              AutoMovieGeometryQuaternion.inverse(baseRot),
              AutoMovieGeometryQuaternion.multiply(swivelled(deltaWorld), upperWorld.rotation),
            ),
          ),
        );
        // Both signs of a quaternion give the same shortest vector.
        const swingVec: IAutoMovieVector3 = AutoMovieGeometryRotationOperations.rotationVectorLog(swing);
        const roomX = AutoMovieGeometryRigRoomOperations.roomOf(rig, xCoord, values);
        const roomY = AutoMovieGeometryRigRoomOperations.roomOf(rig, yCoord, values);
        let newXDeg: number = Math.min(
          roomX.most,
          Math.max(roomX.least, AutoMovieGeometryVector3.dot(swingVec, side) * DEG_PER_RAD),
        );
        let newYDeg: number = Math.min(
          roomY.most,
          Math.max(roomY.least, AutoMovieGeometryVector3.dot(swingVec, across) * DEG_PER_RAD),
        );
        const swingBounds: AutoMovieGeometryRigRoomOperations.ISwingBounds = { x: roomX, y: roomY };
        for (let pass: number = 0; pass < 2; ++pass) {
          const at = AutoMovieGeometryRigRoomOperations.swingOf(ball, swingBounds, newXDeg, newYDeg);
          if (at.share <= 1) break;
          newXDeg /= at.share;
          newYDeg /= at.share;
        }
        const xStep: number = (newXDeg - values[xCoord]!) / DEG_PER_RAD;
        const yStep: number = (newYDeg - values[yCoord]!) / DEG_PER_RAD;
        outStep[xUnknown] = xStep;
        outStep[yUnknown] = yStep;
        // 1e-5 rad (~0.0006 deg) minimum angular step threshold to report a warm-start move.
        movedRoot = Math.abs(xStep) > 1e-5 || Math.abs(yStep) > 1e-5;
        if (twistUnknown >= 0 && (stretched || freedoms[twistUnknown]!.habit)) {
          const twistRad: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryRotationOperations.rotationVectorLog(twist), axis);
          const roomT = AutoMovieGeometryRigRoomOperations.roomOf(rig, twistCoord, values);
          const newTwistDeg: number = Math.min(
            roomT.most,
            Math.max(roomT.least, twistRad * DEG_PER_RAD),
          );
          const tStep: number = (newTwistDeg -
            values[twistCoord]!) /
            DEG_PER_RAD;
          outStep[twistUnknown] = tStep;
          // 1e-5 rad minimum twist step threshold.
          if (Math.abs(tStep) > 1e-5) movedRoot = true;
        }
      }
    }
  }
  // 1e-5 rad minimum hinge step threshold.
  return Math.abs(appliedHingeRad) > 1e-5 || movedRoot;

  /** The turn that lines the chain up, followed by the swivel about that line. */
  function swivelled(aligned: IAutoMovieQuaternion): IAutoMovieQuaternion {
    if (swivel === 0 || rawDist === 0) return aligned;
    return AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(toTarget, swivel / rawDist)),
      aligned,
    );
  }
}

interface IOrthoAxes {
  readonly coords: readonly number[];
  readonly unknowns: readonly number[];
  readonly axes: readonly IAutoMovieVector3[];
}

/**
 * Detect a joint whose motion is 1..3 mutually orthogonal pure turn axes, all
 * belonging to this pose solve's unknowns, with at least `minAxes` axes.
 */
function orthoAxesOf(
  rig: IAutoMovieResolvedRig,
  link: number,
  columns: Int32Array,
  minAxes: number,
): IOrthoAxes | null {
  const info = rig.links[link]!;
  if (info.joint < 0) return null;
  const joint: IAutoMovieRigJoint = rig.rig.joints![info.joint]!;
  if (joint.motion.type !== "axes") return null;
  const { axes } = joint.motion;
  if (axes.length < minAxes || axes.length > 3) return null;
  const coords: number[] = [];
  const unknowns: number[] = [];
  const dirs: IAutoMovieVector3[] = [];
  for (let k: number = 0; k < axes.length; ++k) {
    const axis = axes[k]!;
    if (axis.motion !== "turn") return null;
    const coord: number = info.first + k;
    const unknown: number = columns[coord]!;
    if (unknown < 0) return null;
    const len: number = AutoMovieGeometryVector3.length(axis.direction);
    if (len < 0.999 || len > 1.001) return null;
    coords.push(coord);
    unknowns.push(unknown);
    dirs.push(AutoMovieGeometryVector3.scale(axis.direction, 1 / len));
  }
  for (let i: number = 0; i < dirs.length; ++i)
    for (let j: number = i + 1; j < dirs.length; ++j)
      if (Math.abs(AutoMovieGeometryVector3.dot(dirs[i]!, dirs[j]!)) > 1e-4) return null;
  return { coords, unknowns, axes: dirs };
}

/**
 * Minimum-angle world rotation taking `from` direction to `to` direction, or `null` where one is
 * shorter than 1e-6 m and has no direction. Opposite directions turn about `fallbackAxis`.
 */
function alignRotation(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  fallbackAxis: IAutoMovieVector3,
): IAutoMovieQuaternion | null {
  const lenA: number = AutoMovieGeometryVector3.length(from);
  const lenB: number = AutoMovieGeometryVector3.length(to);
  if (lenA <= 1e-6 || lenB <= 1e-6) return null;
  const dirA: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(from, 1 / lenA);
  const dirB: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(to, 1 / lenB);
  const dot: number = Math.min(1, Math.max(-1, AutoMovieGeometryVector3.dot(dirA, dirB)));
  const cross: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(dirA, dirB);
  const crossLen: number = AutoMovieGeometryVector3.length(cross);
  if (crossLen > 1e-9) {
    return AutoMovieGeometryQuaternion.fromAxisAngleVector(
      AutoMovieGeometryVector3.scale(cross, AutoMovieGeometryMath.atan2(crossLen, dot) / crossLen),
    );
  }
  if (dot < 0) {
    const perp: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      fallbackAxis,
      AutoMovieGeometryVector3.scale(dirA, AutoMovieGeometryVector3.dot(fallbackAxis, dirA)),
    );
    const perpLen: number = AutoMovieGeometryVector3.length(perp);
    if (perpLen > 1e-6)
      return AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(perp, Math.PI / perpLen));
  }
  return IDENTITY;
}

/**
 * The degrees of a joint whose attitude is nearest to a wanted one, cut at their rooms.
 *
 * Of two solutions, take the one nearest to the present values.
 */
function turnsNear(
  rig: IAutoMovieResolvedRig,
  { coords, axes }: IOrthoAxes,
  localRot: IAutoMovieQuaternion,
  values: Float64Array,
): readonly number[] {
  let best: readonly number[] = [];
  let bestCost: number = Infinity;
  const before: readonly number[] = coords.map((coord) => values[coord]! * RAD_PER_DEG);
  for (const { angles } of solveAxisAngles(localRot, axes, before)) {
    const degs: number[] = [];
    let cost: number = 0;
    for (const [k, coord] of coords.entries()) {
      const room: AutoMovieGeometryRigRoomOperations.IRigRoom = AutoMovieGeometryRigRoomOperations.roomOf(rig, coord, values);
      const cur: number = values[coord]!;
      // The whole turn nearest to the present value.
      const deg: number = cur + (((angles[k]! * DEG_PER_RAD - cur) % 360 + 540) % 360) - 180;
      const clamped: number = Math.min(room.most, Math.max(room.least, deg));
      degs.push(clamped);
      const diff: number = clamped - cur;
      cost += diff * diff;
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = degs;
    }
  }
  return best;
}
