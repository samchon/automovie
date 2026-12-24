import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import {
  AutoMovieHumanModel,
  AutoMovieHumanoidRestFrame,
} from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieMesh,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMovieModelSiteSample,
  IAutoMovieMotionSample,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieCompilerModel as Model,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { gripSites } from "../human-action/gripSites";
import { isHanging } from "../human-action/isHanging";
import { standingArms } from "../human-action/standingArms";
import { barSites } from "../human-bar/barSites";
import { isBar } from "../human-bar/isBar";
import { dressingSites } from "../human-dressing/dressingSites";
import { crawlGait } from "../human-floor/crawlGait";
import { isDirectDescent } from "../human-floor/isDirectDescent";
import { goalFrames } from "../human-goals/goalFrames";
import { handSites } from "../human-hand/handSites";
import { mountSites } from "../human-mount/mountSites";
import { releaseSites } from "../human-release/releaseSites";
import { rideSites } from "../human-ride/rideSites";
import { supportSites } from "../human-support/supportSites";
import { traceSites } from "../human-trace/traceSites";
import { motionFailure } from "../motion/motionFailure";
import { withoutValue } from "../query-answer/withoutValue";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { carrierGeometry } from "./carrierGeometry";
import { clinicalBones } from "./clinicalBones";
import { humanSite } from "./humanSite";
import { humanSocket } from "./humanSocket";
import { rigSite, type IRig } from "./retainedRigs";
import { shapeId } from "./shapeId";

/** Bind only demanded projections. Every retained frame and solid is already in world metres. */
export function prepareSubject(
  request: IAutoMovieCompilerRequest,
  snapshot: IPerformanceSnapshot,
  row: IPerformanceSnapshot["performers"][number],
  demand: Reader.IRequest,
  placements: readonly IAutoMovieEnvironment.IPlacement[],
  recording: boolean = false,
): IAutoMovieResult<{
  readonly rig?: IRig;
  readonly subject: Reader.ISubject;
  readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
  readonly model: Model.ISource | IAutoMovieModelPublication;
}, IAutoMovieCompilerFinding, null> {
  const { id, source, pose } = row;
  let model: Model.ISource | IAutoMovieModelPublication;
  let root: IAutoMovieRigidTransform;
  if (source.type === "spawn") {
    const { subject } = source;
    model = subject.type === "reference"
      ? { target: subject.target, id: subject.id, scope: subject.scope }
      : { target: subject.type, id: subject.id, scope: [...(snapshot.selection.scope ?? []),
        { type: "performance", id: snapshot.selection.id }, { type: "performer", id }] };
    root = source.frame;
  } else {
    const candidates: readonly IAutoMovieEnvironment.IPlacement[] = placements.filter((
      item,
    ) =>
      source.path.length === item.path.length && source.path.every((key, i) => key === item.path[i]) &&
      source.iterations.length === item.iterations.length && source.iterations.every((
        n,
        i,
      ) => n === item.iterations[i]));
    const instance: IAutoMovieEnvironment.IPlacement | undefined = candidates[0];
    if (candidates.length !== 1 || !instance?.model) return motionFailure("motion.entry", "reference",
      id, "a unique placed model", "The placement is missing, ambiguous or has no rig.");
    if (
      instance.anchored &&
      snapshot.timing.actions.some((a) => a.performer === id)
    )
      return motionFailure("motion.entry", "placement", id,
        "a movable placement", "A welded root cannot move.");
    model = instance.model;
    root = instance.frame;
  }
  const placement: IAutoMovieTransform = Transform.of(
    root.position,
    root.rotation,
  );
  let motion: IAutoMovieMotionSample | null = null;
  let clinical: Reader.IClinical | null = null;
  if (pose && !("type" in pose)) {
    motion = { expression: null, pose: {
      ...pose, joints: [...pose.joints], helpers: pose.helpers ? [...pose.helpers] : undefined,
    } };
  } else if (pose) {
    if (
      typeof model === "string" ||
      !("target" in
      model) ||
      model.target !== "human"
    )
      return motionFailure("motion.entry", "parameter", id, "a human model", "Clinical coordinates require a human.");
    const measured: IAutoMovieResult<IAutoMovieModelProducts["kinematics"], IAutoMovieCompilerFinding, IAutoMovieModelProducts["kinematics"] | null> =
      request.model.product(
        { target: "human", id: model.id, scope: model.scope },
        { type: "kinematics", pose: pose.pose },
      );
    if (!measured.success) return withoutValue(measured);
    const { arms, legs } = pose.pose;
    clinical = {
      pose: {
        ...pose.pose,
        arms: arms ? { left: arms.left ?? {}, right: arms.right ?? {} } : undefined,
        legs: legs ? { left: legs.left ?? {}, right: legs.right ?? {} } : undefined,
      },
      projection: measured.value,
    };
  }
  const frames: Reader.IFrame[] = [];
  const requests: Reader.IFrameRequest[] = demand.frames?.filter((f) => f.performer === id) ??
    [];
  const projected: Map<string, IAutoMovieRigidTransform> = new Map();
  const keypoints: boolean = demand.keypoints?.includes(id) === true;
  let bones: Reader.ISubject["bones"] = null;
  let retained: IRig | undefined;
  const polygon = demand.polygon?.includes(id);
  const groups = snapshot.groupContacts.filter((group) =>
    group.members.includes(id),
  );
  const marker = groups.find((group) => group.material)?.material;
  const physical = snapshot.simulations.some((window) => window.kind !== "kinematic" &&
    Object.hasOwn(window.subjects, id));
  const shaped = demand.shapes?.includes(id) || groups.length > 0;
  const animated = row.shown || snapshot.gazes?.some((gaze) => gaze.subject === id) ||
    snapshot.timing.humans?.some((part) => part.row.performer === id &&
    (!!part.travel || !!part.step || !!part.climb || !!part.ladder || !!part.aerial || !!part.intercept || !!part.score ||
    part.parts.some((p) => p.type !== "cue" && p.type !== "entered" && p.type !== "claim" && p.type !== "contact")));
  const sites = new Map<string, { bone: AutoMovieHumanoidBone; frame: IAutoMovieRigidTransform }>();
  const names = new Set(
    requests.filter((r) => r.type === "site").map((r) => r.path[0]),
  );
  for (const gaze of snapshot.gazes ?? []) for (const { target } of gaze.dwells)
    if (
      (target.kind === "person" &&
      target.subject === id) ||
      (target.kind === "self" &&
      gaze.subject === id)
    )
      names.add(target.region);
  const actions = snapshot.timing.humans ?? [];
  const ownActions = actions.filter((action) => action.row.performer === id);
  const mass = demand.mass?.includes(id) || ownActions.some((action) => !!action.intercept || !!action.aerial?.turns || action.parts.some((
    part,
  ) =>
    part.type === "standUp" || part.type === "scoot" ||
    (part.type === "lieDown" && action.row.entryBase !== "lying" && !isDirectDescent(action.row.entryBase, part.props)) ||
    (part.type === "support" && part.props.contacts?.some(({ target }) =>
      target && "type" in target && target.type === "seat" && !!target.contacts?.length)) ||
    (action.row.entryBase === "standing" && (part.type === "gripOn" || part.type === "gripDrive" ||
      (part.type === "reachArm" && part.props.recourse?.some((mode) => mode === "lean" || mode === "lower")))) ||
    part.type === "bearPerson" || part.type === "support" && !!part.props.keys?.length &&
      (part.props.balance !== "free" ||
        (!!part.props.flights?.length && part.props.contacts?.some((c) => c.effector.type === "hand")))));
  const walks = ownActions.some((action) => !!action.travel?.continuous);
  const steps = ownActions.flatMap((action) =>
    action.step ? [{ action: action.row, clock: action.step }] : [],
  );
  if (steps.length || ownActions.some((item) => item.climb)) for (
    const site of
    ["heelLeft", "ballLeft", "toeLeft", "heelRight", "ballRight", "toeRight"]
  )
    names.add(site);
  const ladder = ownActions.some((item) => item.ladder);
  if (ladder)
    for (const site of ["gripLeft", "gripRight", "palmLeft", "palmRight", "soleLeft", "soleRight",
      "heelLeft", "ballLeft", "toeLeft", "heelRight", "ballRight", "toeRight"])
      names.add(site);
  for (const action of ownActions) {
    const receiver = action.intercept?.part.props.receiver;
    if (receiver?.type === "palms" || receiver?.type === "surface")
      names.add("palmLeft").add("palmRight");
    if (receiver?.type === "grip" && receiver.side)
      names.add(receiver.side === "left" ? "gripLeft" : "gripRight");
    const hanging = action.parts.some(isHanging);
    if (hanging || (action.aerial && action.row.entryBase === "hanging"))
      names.add("gripLeft").add("gripRight");
    const supports = { ...action, parts: action.parts.filter((p) =>
      p.type !== "support" || (!isHanging(p) && !isBar(action, p))) };
    for (const name of supportSites(supports)) names.add(name);
    for (const part of action.parts) {
      if (part.type === "bearingCompress" && part.props.site.type === "site" &&
          (part.props.site.entity === undefined ||
            part.props.site.entity === id))
        names.add(part.props.site.site);
    }
    if (!action.aerial) continue;
    for (const part of action.parts) {
      if (part.type === "flightLand" || part.type === "flightTakeoff" || part.type === "flightFall" ||
          (part.type === "flight" && part.props.landing === "feet")) {
        names.add("soleLeft");
        names.add("soleRight");
      }
      if (part.type === "flightTakeoff" || part.type === "flightLand") {
        names.add("ballLeft");
        names.add("ballRight");
      }
    }
  }
  const goals = goalFrames(actions, id);
  const dressing = dressingSites(actions, id);
  goals.links.push(...dressing.links);
  for (const name of dressing.sites) names.add(name);
  for (const name of barSites(actions, id)) names.add(name);
  for (const name of mountSites(actions, id)) names.add(name);
  for (const name of rideSites(actions, id)) names.add(name);
  for (const name of handSites(actions, id)) names.add(name);
  for (const name of traceSites(actions, id)) names.add(name);
  for (const name of releaseSites(actions, id)) names.add(name);
  for (const name of goals.sites) names.add(name);
  for (const name of gripSites(actions, id)) names.add(name);
  for (const force of snapshot.forces) {
    if (force.subject !== id) continue;
    if (typeof force.at === "string") names.add(force.at);
    else if (force.at.type === "region") names.add(force.at.region);
  }
  for (const group of groups)
    for (const { a, b } of group.contacts)
      for (const end of [a, b])
        if (end.subject === id && "region" in end && end.region)
          names.add(end.region);
  const carries = snapshot.props.some((p) => p.worn?.subject === id || p.held?.subject === id ||
    (p.mate && p.mate.type !== "socket" && p.mate.wearer === id));
  for (const { mate } of snapshot.props)
    if (mate?.type === "contact" && mate.wearer === id) names.add(mate.region);
  for (const { held } of snapshot.props)
    if (held?.subject === id)
      names.add(held.side === "left" ? "gripLeft" : "gripRight");
  const human = typeof model !== "string" && "target" in model && model.target === "human"
    ? { target: "human" as const, id: model.id, scope: model.scope }
    : undefined;
  if (human && row.watched) names.add("mouth");
  // Human measures the terminal surface against its distal segment. Reuse
  // the same material station for aiming and observing the final fitted pose.
  if (human) for (const frame of requests)
    if (frame.type === "display-site" && terminal.test(frame.path[0]))
      names.add(frame.path[0]);
  const first = human && ownActions.find(({ row }) => row.overlay === null);
  // The skeleton's bind pose is not a standing entry. Preserve authored
  // clinical or joint poses and establish the quiet stance once otherwise.
  const resting = !pose && first?.row.entryBase === "standing";
  let standingBody: IAutoMovieModelProducts.IHumanSegments | undefined;
  let standingGeometry: IRig["geometry"];
  if (first?.row.entryBase === "standing" && first.parts.some((part) =>
    part.type === "entered" || part.type === "standingEntry" || part.type === "enteredStanding" ||
    (part.type === "stand" && !part.props.on && !part.props.side)))
    names.add("ballLeft").add("ballRight");
  if (row.measures?.length && !human) return motionFailure("motion.measure", "reference", id,
    "a measured human", "Body dimensions are unavailable for this performer.");
  if (demand.mass?.includes(id) && !human) return motionFailure("motion.mass", "parameter", id,
    "a canonical human", "Segment mass requires a human rig.");
  if (!human) {
    for (const type of ["joint", "site"] as const) {
      for (const name of type === "joint" ? goals.links : names)
        if (
          !requests.some((frame) => frame.type === type && frame.path.length === 1 && frame.path[0] === name)
        )
          requests.push({ performer: id, type, path: [name] });
    }
  }
  if (polygon && !human) return motionFailure("motion.frame", "parameter", id,
    "a canonical human", "Only Human supplies polygon bind slots.");
  if (animated || ((shaped ||
    mass ||
    physical) &&
    human) || recording || keypoints || polygon || carries ||
      (human &&
        (names.size ||
        goals.links.length)) || requests.some((frame) => frame.type === "joint")) {
    let display: IRig["display"];
    let skeleton: IAutoMovieSkeleton | null | undefined;
    if (human) {
      const rig = request.model.product(human, { type: "humanoid" });
      if (!rig.success) return withoutValue(rig);
      skeleton = rig.value.skeleton;
      if (polygon) {
        const bind = request.model.product(human, { type: "polygonBind" });
        if (!bind.success) return withoutValue(bind);
        display = AutoMovieHumanModel.prepareDisplay(rig.value, bind.value);
      }
      const soles = (mass && shaped) || snapshot.timing.humans?.some((a) => a.row.performer === id && (a.travel || a.intercept ||
        a.parts.some((part) => part.type === "contact" && part.props.kind === "plant")))
        ? ["heelLeft", "ballLeft", "toeLeft", "heelRight", "ballRight", "toeRight"] : [];
      for (const site of new Set([...names, ...soles])) {
        if (!humanSite(site)) return motionFailure("motion.frame", "reference", site,
          "a measured socket or region", "The Human site name is unknown.");
        const result = request.model.product(human, {
          type: "humanoidSite",
          site,
        });
        if (!result.success) {
          // A missing optional observation withholds the sole verdict only.
          if (!names.has(site)) continue;
          return withoutValue(result);
        }
        sites.set(site, humanSocket(result.value));
      }
    } else {
      const scene = request.model.product(model, { type: "scene" });
      if (!scene.success) return withoutValue(scene);
      skeleton = scene.value.skeleton;
    }
    if (skeleton) {
      const resolve = K.prepareResolvePose(
        skeleton,
        AutoMovieGeometryHumanoidJointAxes,
        AutoMovieHumanoidRestFrame,
      );
      const declared = new Map(
        skeleton.bones.map(({ bone, parent }) => [bone, parent]),
      );
      let standing: ReturnType<typeof standingArms>;
      if (human && resting) {
        const weighed = mass || physical || walks
          ? request.model.product(human, { type: "humanSegments" })
          : undefined;
        // A walk weighs its legs where it can. A body without a mass walks on published shares.
        if (weighed && !weighed.success && (mass ||
          physical))
          return withoutValue(weighed);
        if (weighed?.success) {
          standingBody = weighed.value;
          standingGeometry = standingBody;
        } else {
          const solids = request.model.product(human, { type: "solids" });
          if (!solids.success) return withoutValue(solids);
          const geometry = carrierGeometry(declared, solids.value);
          if (!geometry) return motionFailure("motion.stand", "reference", id,
            "posed carriers for all solids", "A standing collider has no matching physical bone.");
          standingGeometry = geometry;
        }
        standing = standingArms(skeleton.id, resolve, standingGeometry);
        if (!standing) return motionFailure("motion.stand", "contact", id,
          "relaxed arms clear of the trunk", "The standing body has no clear arm posture.");
      }
      const base = motion?.pose ??
        standing?.pose ??
        { skeleton: skeleton.id, root: null, joints: [] };
      if (human && !motion && !clinical)
        motion = { expression: null, pose: base };
      const posed: IAutoMovieResolvedBone[] = clinical
        ? clinicalBones(skeleton, clinical.projection)
        : (standing?.posed ?? resolve(base));
      bones = K.indexResolvedBones(posed);
      if (clinical && animated) {
        // IK applies increments to the entered angles. Recover those from
        // the same clamped placements that supply its world-space pivots.
        const joints: { bone: AutoMovieHumanoidBone; flexion: number | null; abduction: number | null; twist: number | null }[] = [];
        for (let i = 0; i < skeleton.bones.length; ++i) {
          const { bone, axes, rest, constraint } = skeleton.bones[i]!;
          const placed = bones?.[Index[bone]];
          if (!placed) continue;
          const limits = Rom.readJointRomConstraint(bone, constraint);
          if (!limits) continue;
          const decode = K.prepareDecomposeJointRotation(
            axes ?? AutoMovieGeometryHumanoidJointAxes[bone],
            AutoMovieHumanoidRestFrame[bone],
            { bone, constraint: limits },
          );
          joints.push({
            bone,
            ...decode(Q.multiply(Q.inverse(rest.rotation), placed.localRotation)),
          });
        }
        motion = { expression: null, pose: { ...base, joints } };
      }
      const parents = new Map<AutoMovieHumanoidBone, AutoMovieHumanoidBone | null>();
      for (let i = 0; i < posed.length; ++i) {
        const b = posed[i]!.bone;
        parents.set(b, declared.get(b) ?? null);
      }
      retained = { parents, sites, steps, display, skeleton, human: !!human,
        resolve: (pose) => K.indexResolvedBones(resolve(pose)) };
      for (const bone of posed)
        projected.set(bone.bone, { position: bone.worldPosition, rotation: bone.worldRotation });
    }
  }
  if (keypoints) for (const name of projected.keys())
    if (
      !requests.some((frame) => frame.type === "joint" && frame.path.length === 1 && frame.path[0] === name)
    )
      requests.push({ performer: id, type: "joint", path: [name] });
  const transfer = actions.some(({ parts, row }) => parts.some((part) =>
    part.type === "ride" && part.props.transfer && (human ? row.performer === id : part.props.site.entity === id)));
  const seatPoints = new Set<string | undefined>();
  if (!human) for (const action of actions) for (const part of action.parts) {
    if (part.type === "support") {
      for (const { target } of part.props.contacts ?? [])
        if (
          target &&
          "type" in target &&
          target.type === "seat" &&
          target.seat.carrier === id
        )
          seatPoints.add(target.seat.point);
      for (const stance of part.props.stances ?? [])
        for (const { target } of stance.contacts)
          if (
            target &&
            "type" in target &&
            target.type === "seat" &&
            target.seat.carrier === id
          )
            seatPoints.add(target.seat.point);
    } else if (part.type === "ride" && part.props.site.entity === id) {
      seatPoints.add(
        part.props.site.type === "site" ? part.props.site.site : undefined,
      );
    }
  }
  if (!human && (seatPoints.size || transfer)) {
    const stations = request.model.product(model, { type: "affordances" });
    if (!stations.success) return withoutValue(stations);
    const saddleDepths = new Map<string, number>();
    const roundHandles = new Set<string>();
    for (const site of stations.value) {
      if (site.kind === "seat") {
        if (site.depth !== undefined) saddleDepths.set(site.id, site.depth);
        if (!seatPoints.has(undefined) && !seatPoints.has(site.id)) continue;
        for (
          const name of
          [
            site.id,
            ...Object.values(site.footrests ?? {}),
            ...Object.values(site.handholds ?? {}),
          ]
        ) {
          if (!name || names.has(name)) continue;
          names.add(name);
          requests.push({ performer: id, type: "site", path: [name] });
        }
      } else if (site.kind === "handle" && site.symmetry === "round")
        roundHandles.add(site.id);
    }
    retained =
      { parents: new Map(), sites, ...retained, saddleDepths, roundHandles, affordances: stations.value };
  }
  if (requests.length) {
    for (const frame of requests) {
      if (frame.type !== "part" && frame.path.length !== 1)
        return motionFailure("motion.frame", "reference", frame.path.join("/"),
          "a frame in the selected rig", "Nested paths cannot be resolved by their final name alone.");
      if (
        frame.type === "display-site" &&
        (clinical ||
        row.skins ||
        (human ? !terminal.test(frame.path[0]) : motion))
      )
        return motionFailure("motion.frame", "service", frame.path[0],
          "a corrected display binding", "The deformed site requires its surface binding.");
    }
    const modelSites: string[] = requests.filter((f) => !human && (f.type === "site" || f.type === "display-site"))
      .map((f) => f.path[f.path.length - 1]!);
    let reader: IAutoMovieModelReader | undefined;
    const joints: Map<string, IAutoMovieTransform> = new Map();
    if (
      modelSites.length ||
      requests.some((f) => f.type === "joint" && !projected.has(f.path[0]))
    ) {
      const prepared: ReturnType<Model["prepare"]> = request.model.prepare(
        model,
        {
          tables: modelSites.length ? ["site"] : [],
          sites: modelSites,
        },
      );
      if (!prepared.success) return withoutValue(prepared);
      reader = prepared.value;
      for (const joint of reader.joints) {
        const parent: IAutoMovieTransform | undefined = joint.parent === null
          ? placement
          : joints.get(joint.parent);
        if (parent) joints.set(joint.id, Transform.compose(parent, joint.rest));
      }
    }
    for (const frame of requests) {
      const name: string = frame.path[frame.path.length - 1]!;
      let world: IAutoMovieTransform | undefined;
      if (frame.type === "joint") {
        const bone: IAutoMovieRigidTransform | undefined = projected.get(name);
        world =
          bone ? Transform.compose(placement, Transform.of(bone.position, bone.rotation)) : joints.get(name);
      } else if (
        human &&
        (frame.type === "site" ||
        frame.type === "display-site")
      ) {
        const local = retained && bones && rigSite(retained, bones, name);
        if (local)
          world =
            Transform.compose(placement, Transform.of(local.position, local.rotation));
      } else if (frame.type === "part") {
        const features: IAutoMovieResult<IAutoMovieModelProducts["features"], IAutoMovieCompilerFinding, IAutoMovieModelProducts["features"] | null> =
          request.model.product(model, { type: "features" });
        if (!features.success) return withoutValue(features);
        const matches: IAutoMovieModelProducts.IFeature[] = features.value.filter((
          f,
        ) => f.source.feature === frame.feature &&
          f.source.path.length === frame.path.length && f.source.path.every((
            key,
            i,
          ) => key === frame.path[i]));
        if (matches.length === 1)
          world = Transform.compose(placement, matches[0]!.frame);
      } else {
        const result: IAutoMovieResult<IAutoMovieModelSiteSample, IAutoMovieCompilerFinding, IAutoMovieModelSiteSample | null> =
          reader!.read({ type: "site", id: name, state: {}, placement });
        if (!result.success) return withoutValue(result);
        world = result.value.frame;
      }
      if (!world) return motionFailure("motion.frame", "reference", name, "a unique requested frame",
        "No frame belongs to that subject and path.");
      frames.push({ ...frame, world });
    }
  }
  const shapes: IAutoMovieEnvironmentCollisionShape[] = [];
  const balance = demand.mass?.includes(id) && demand.shapes?.includes(id);
  const seats = snapshot.props.flatMap(({ mate }) =>
    mate?.type === "segment" && mate.wearer === id ? [mate.bone] : [],
  );
  const hip = snapshot.props.some(
    ({ mate }) => mate?.type === "hip" && mate.wearer === id,
  );
  const compress = ownActions.some((action) =>
    action.parts.some((part) => part.type === "bearingCompress"),
  );
  if (
    human &&
    (row.measures?.length ||
    balance ||
    seats.length ||
    transfer ||
    compress)
  ) {
    retained ??= { parents: new Map(), sites, human: true };
    const names = new Set(row.measures);
    if (transfer) names.add("thighRadius");
    if (compress) names.add("chestDepth");
    if (seats.includes("head")) names.add("stature");
    if (seats.includes("leftHand") || seats.includes("rightHand"))
      names.add("hand");
    if (balance) {
      names.add("hipHeight");
      names.add("stature");
    }
    const measures = new Map<keyof IAutoMovieBodyMeasure, number>();
    for (const name of names) {
      const measurement = request.model.product(human, {
        type: "bodyMeasure",
        name,
      });
      if (measurement.success) measures.set(name, measurement.value);
      else if (
        row.measures?.includes(name) ||
        transfer && name === "thighRadius"
      )
        return withoutValue(measurement);
    }
    retained = { ...retained, attributes: row.profile?.attributes, measures,
      hipHeight: measures.get("hipHeight"), stature: measures.get("stature") };
  }
  const floor = ownActions.some((action) => !!action.score || action.parts.some((
    part,
  ) =>
    part.type === "crawlDown" || (part.type === "crawl" && crawlGait(part.props).knees) ||
    part.type === "tumble" || part.type === "lieDown" || part.type === "lieOn" ||
    (part.type === "lookAt" && !!part.props.hanging?.length)));
  // Closing each digit or avoiding trunk collisions during animated actions
  // requires segment capsules even when the caller requests no collision output.
  if (
    (animated ||
    shaped ||
    mass ||
    physical ||
    hip ||
    floor ||
    ladder ||
    goals.skin ||
    row.clothed) &&
    retained &&
    human &&
    bones
  ) {
    const weight = walks && !standingGeometry && !physical && !mass
      ? request.model.product(human, { type: "humanSegments" })
      : undefined;
    if (physical) {
      const profile = request.model.product(human, { type: "profile" });
      if (!profile.success) return withoutValue(profile);
      retained =
        { ...retained, profile: profile.value, segments: profile.value };
    } else if (standingGeometry) {
      retained =
        standingBody ? { ...retained, segments: standingBody } : { ...retained, geometry: standingGeometry };
    } else if (mass) {
      const body = request.model.product(human, { type: "humanSegments" });
      if (!body.success) return withoutValue(body);
      retained = { ...retained, segments: body.value };
    } else if (weight?.success) {
      retained = { ...retained, segments: weight.value };
    } else if (!marker || hip || floor || ladder || goals.skin || row.clothed) {
      const solids = request.model.product(human, { type: "solids" });
      if (!solids.success) return withoutValue(solids);
      const geometry = carrierGeometry(retained.parents, solids.value);
      if (!geometry) return motionFailure("motion.frame", "reference", id,
        "posed carriers for all solids", "A query collider has no matching physical bone.");
      retained = { ...retained, geometry };
    }
    const segments = !shaped
      ? []
      : marker
        ? [
            {
              bone: marker.bone,
              shapes: [
                {
                  id: "marker",
                  kind: "sphere" as const,
                  radius: marker.radius,
                  material: "",
                  transform: {
                    position: { x: 0, y: 0, z: 0 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
              ],
            },
          ]
        : (retained.geometry ?? retained.segments)!.segments;
    const toRoot = Rigid.prepareCompose(root);
    for (let i = 0; i < segments.length; ++i) {
      const segment = segments[i]!;
      const local = rigSite(retained, bones, segment.bone);
      if (!local && segment.shapes.length) return motionFailure("motion.frame", "reference", segment.bone,
        "a reachable collider carrier", "The physical segment is absent from this pose.");
      if (!local) continue;
      const frame = toRoot(local);
      const toShape = Rigid.prepareCompose(frame);
      for (let j = 0; j < segment.shapes.length; ++j) {
        const shape = segment.shapes[j]!;
        const { id: key, transform, material, ...geometry } = shape;
        shapes.push({
          id: shapeId(id, segment.bone, key),
          entryId: id,
          partId: segment.bone,
          bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(
            frame,
          ),
          frame: toShape(transform),
          anchored: false,
          geometry,
          material: null,
        });
      }
    }
  } else if (shaped) {
    const result: IAutoMovieResult<IAutoMovieModelProducts["solids"], IAutoMovieCompilerFinding, IAutoMovieModelProducts["solids"] | null> =
      request.model.product(model, { type: "solids" });
    if (!result.success) return withoutValue(result);
    const toWorld: ReturnType<typeof Rigid.prepareCompose> = Rigid.prepareCompose(
      root,
    );
    for (const [partId, solids] of Object.entries(result.value))
      for (const shape of solids) {
        const { id: key, transform, material, ...geometry } = shape;
        shapes.push({
          id: shapeId(id, partId, key),
          entryId: id,
          partId,
          bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(
            root,
          ),
          frame: toWorld(transform),
          anchored: false,
          geometry,
          material: "model" in model
            ? (model.model.surfaces[partId] ?? model.model.material)
            : null,
        });
      }
  }
  const surfaces: Reader.ISubject["surfaces"][number][] = [];
  const bindings: Reader.ISurface[] = [];
  if (demand.display?.includes(id)) {
    const publication: ReturnType<Model["compile"]> = "model" in model
      ? { success: true, value: model }
      : request.model.compile(model);
    if (!publication.success) return withoutValue(publication);
    for (let p = 0; p < publication.value.model.parts.length; ++p) {
      const part = publication.value.model.parts[p]!;
      if (part.geometry.type !== "mesh") continue;
      const mesh: IAutoMovieMesh = part.geometry.mesh;
      const count: number = mesh.positions.length / 3;
      const rows = new Array<number>(count);
      const physVerts = mesh.physicalVertices?.vertices;
      const physicalVertices = new Array<number>(count);
      for (let i = 0; i < count; ++i) {
        rows[i] = i;
        physicalVertices[i] = physVerts ? (physVerts[i] ?? i) : i;
      }
      surfaces.push(mesh);
      bindings.push({
        mesh: part.id,
        part: [part.id],
        bind: publication.value.key,
        rows,
        physicalVertices,
      });
    }
  }
  return {
    success: true,
    value: {
      shapes,
      rig: retained,
      model,
      subject: {
        id,
        root,
        placement: source.type === "placement" ? source : null,
        frames,
        motion,
        clinical,
        bones,
        polygon: null,
        velocity: null,
        angularVelocity: null,
        surfaces,
        bindings,
        travel: [],
        limbs: [],
        layers: [],
        coverage: null,
      },
    },
  };
}

const terminal = /^(?:thumb|index|middle|ring|little)(?:Tip|Pad)(?:Left|Right)$/;
