import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryInterpolationOperations as Interpolation,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { prepareReach } from "../human-goals/prepareReach";
import { motionFailure } from "../motion/motionFailure";
import type { IFlightBody } from "../projectile-flight/IFlightBody";
import type { IRelease } from "../projectile-flight/IRelease";
import type { IThrower } from "../projectile-flight/IThrower";
import { prepareLaunch } from "../projectile-flight/prepareLaunch";
import { prepareRebound } from "../projectile-flight/prepareRebound";
import { followCurve } from "./followCurve";
import type { IReleaseSwing } from "./IReleaseSwing";
import type { IReleasingHands } from "./IReleasingHands";
import { passingSpeed } from "./passingSpeed";
import { releaseMaterial } from "./releaseMaterial";
import { secondMaterial } from "./secondMaterial";

/** Swing the releasing hands through the release frame with the velocity of the launch. */
export function releaseSwing(
  context: IGoalContext,
  prior: Reader,
  row: Reader.IAction,
  props: IRelease["props"],
  releases: ReadonlyMap<string, Pick<IRelease, "time">>,
  thrower: IThrower,
  { lead, others, prop }: IReleasingHands,
): IAutoMovieResult<IReleaseSwing, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { swing, aim } = props;
  if (!swing?.point)
    return motionFailure("motion.release", "service", action, "a release frame",
      "No law determines the missing release pose.", ["swing", "point"]);
  const { point, follow, stages } = swing;
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const start = times.get(swing.start), time = times.get(props.time), end = times.get(swing.end);
  if (start === undefined || time === undefined || end === undefined ||
      !(row.interval.start <= start && start < time && time <= row.interval.end && time < end))
    return motionFailure("motion.release", "timing", props.time, "a played delivery before recovery",
      "The release is missing or outside its swing.", ["time"]);
  const material = releaseMaterial(context, prior, row, props, lead, prop, start, time);
  if (!material.success) return material;
  const body: IFlightBody | undefined = prop === undefined ? { body: null } : context.props.bodies?.get(prop);
  if (!body) return motionFailure("motion.release", "reference", prop ?? null, "a retained flight body",
    "The material origin must be known before aiming.", ["prop"]);
  const thrown: string = prop ?? performer;
  const instant: Reader.IInstant = { filmSecond: time, side: "left" };
  const actor = context.base(performer, instant);
  if (!actor) return motionFailure("motion.release", "reference", performer, "a placed performer",
    "The release has no incoming base pose.");
  const mark = goalFrame(context, point, instant, actor);
  if (!mark.success) return mark;
  const frame = swing.landmark === "wrist" ? Rigid.prepareCompose(mark.value)(material.value) : mark.value;

  const wristAt = (side: AutoMovieHumanSide): Frame | undefined => {
    const owner = context.base(performer, start > 0 ? { filmSecond: start, side: "left" } : { filmSecond: start });
    const wrist = owner?.bones?.[Index[`${side}Hand`]];
    return owner && wrist && Rigid.prepareCompose(owner.root)(Rigid.bone(wrist));
  };
  let windup: IGoalTrack | undefined;
  let delivery: number = start;
  let entered: Frame;
  const last = stages?.at(-1);
  if (stages && last?.type === "goal") {
    const leave = last.end ?? last.start;
    const stop = times.get(leave);
    if (stop === undefined || !(start < stop && stop < time) ||
        (swing.back !== undefined && !stages.some((stage) => stage.type === "goal" && stage.start === swing.back)))
      return motionFailure("motion.release", "timing", leave, "an ordered wind-up before delivery",
        "The throw has no time to leave its last stage.", ["swing", "stages"]);
    delivery = stop;
    const reach = prepareReach(context, new Map(), { ...row, interval: { start, end: stop } },
      { side: lead, start: swing.start, stages });
    if (!reach.success) return reach;
    windup = reach.value;
    const at: Reader.IInstant = { filmSecond: stop, side: "left" };
    const owner = context.base(performer, at);
    if (!owner) return motionFailure("motion.release", "reference", performer, "a posed wind-up",
      "The final stage has no base pose.");
    const goal = windup.at(at, owner);
    if (!goal.success) return goal;
    if (!goal.value?.rotation) return motionFailure("motion.release", "reference", thrown,
      "a wrist frame before delivery", "The final stage has no resolved attitude.");
    entered = { position: goal.value.point, rotation: goal.value.rotation };
  } else {
    if (last || swing.back !== undefined)
      return motionFailure("motion.release", "service", action, "a placed wind-up goal",
        "A stroke or an unplaced wind-up has no departure frame.", ["swing", "back"]);
    const wrist = wristAt(lead);
    if (!wrist) return motionFailure("motion.release", "reference", performer, "the entered wrist",
      "The swing has no departure pose.");
    entered = wrist;
  }
  // Drake a09e1934 math/rigid_transform.h:738-771,809-817 and
  // math/test/rigid_transform_test.cc:431-472. Interpolate the flight
  // material point in world space before inverting the rigid attachment.
  const centre: Vector = body.sphere?.centre ?? { x: 0, y: 0, z: 0 };
  const contact = Rigid.preparePoint(material.value)(centre);
  const attachment: Frame = { position: contact, rotation: material.value.rotation };
  const parent = Rigid.prepareParent(attachment);
  const from: Frame = Rigid.prepareCompose(entered)(attachment);
  const to: Vector = Rigid.preparePoint(frame)(centre);
  const duration: number = time - delivery;
  const after: number = end - time;

  let distance: number | undefined;
  if (follow) {
    const measured = goalFrame(context, {
      type: "proportional", of: { type: "world", transform: {
        position: { x: 0, y: 0, z: 0 }, rotation: Q.identity(),
      } }, z: follow,
    }, instant, actor);
    if (!measured.success) return measured;
    distance = measured.value.position.z;
  }
  let velocity: Vector;
  let attitude: Launch["attitude"];
  if (aim.type === "inherit") {
    // The hand passes the release on its way from the wind-up, at its own speed.
    const way: Vector = V.subtract(to, from.position);
    const reach: number = V.length(way);
    if (reach === 0) return motionFailure("motion.release", "range", thrown, "a hand that travels to its release",
      "A hand that starts at the release frame has no velocity of its own there.", ["swing", "point"]);
    velocity = V.scale(way, passingSpeed(reach, duration, after, distance) / reach);
  } else if (aim.type === "rebound") {
    const rebound = prepareRebound({ row, props, prop: thrown, time, frame }, prior, releases, body);
    if (!rebound.success) return rebound;
    velocity = rebound.value.velocity;
  } else {
    const launch = prepareLaunch({ row, props: { ...props, sides: [lead, ...others] }, prop: thrown, time, frame },
      prior, releases, body, thrower);
    if (!launch.success) return launch;
    velocity = launch.value.velocity;
    attitude = launch.value.attitude;
  }
  const speed: number = Math.hypot(velocity.x, velocity.y, velocity.z);
  // Even slowing over the recovery covers half of what the release speed would.
  const onward = followCurve(speed, distance ?? speed * after / 2, after);
  if (!onward) return motionFailure("motion.release", "range", thrown, "positive speed and follow-through",
    "The hand cannot follow the release over the requested distance and time.", ["swing", "follow"]);
  const position = V.prepareLerp(from.position, to);
  const rotation = Q.prepareSlerp(from.rotation, frame.rotation);
  const direction: Vector = { x: velocity.x / speed, y: velocity.y / speed, z: velocity.z / speed };
  if (Math.abs(speed * duration) === Infinity || Math.abs(V.distance(from.position, to)) === Infinity)
    return motionFailure("motion.release", "range", thrown, "a representable delivery",
      "The stroke exceeds the world coordinate range.");

  // Drake a09e1934 common/trajectories/piecewise_polynomial.cc:942-977,
  // test/piecewise_polynomial_generation_test.cc:469-497. Ease orientation
  // to rest at release so every point has the same instantaneous velocity.
  const delivered = (second: number): Frame => {
    if (second >= time) return {
      position: V.addScaled(to, direction, onward(second - time)), rotation: frame.rotation,
    };
    const [, , share, tangent] = Interpolation.cubicHermiteBasis((second - delivery) / duration, 0);
    return { position: V.addScaled(position(share), velocity, duration * tangent), rotation: rotation(share) };
  };
  const stop: number = Math.min(end, row.interval.end);
  const held: string | undefined = prop === undefined ? undefined : props.from?.prop ?? prop;
  /** The arm bends the way its base pose bends it. */
  function bent(owner: Reader.ISubject, side: AutoMovieHumanSide): IAutoMovieResult<Vector, IAutoMovieCompilerFinding, null> {
    const elbow = owner.bones?.[Index[`${side}LowerArm`]];
    return elbow ? { success: true, value: Rigid.preparePoint(owner.root)(elbow.worldPosition) }
      : motionFailure("motion.release", "reference", performer, "a posed elbow", "The delivery has no bend plane.");
  }
  const track: IGoalTrack = {
    performer, action, limb: `${lead}Arm`, ...(held !== undefined && { held }), start, end: stop, keys: [delivery, time],
    at(at, owner) {
      const t = at.filmSecond;
      if (t < start || t > stop) return { success: true, value: null };
      if (windup && (t < delivery || (t === delivery && at.side === "left"))) return windup.at(at, owner);
      const bend = bent(owner, lead);
      if (!bend.success) return bend;
      const wrist = parent(delivered(t));
      if (Math.abs(wrist.position.x) === Infinity || Math.abs(wrist.position.y) === Infinity ||
          Math.abs(wrist.position.z) === Infinity || Math.abs(wrist.rotation.x) === Infinity ||
          Math.abs(wrist.rotation.y) === Infinity || Math.abs(wrist.rotation.z) === Infinity ||
          Math.abs(wrist.rotation.w) === Infinity)
        return motionFailure("motion.release", "range", thrown, "a representable wrist frame",
          "The placed delivery exceeds the coordinate range.");
      return { success: true, value: {
        point: wrist.position, rotation: wrist.rotation, bend: bend.value, reach: "exact",
        ...(t <= time && { contact }),
      } };
    },
  };
  const tracks: IGoalTrack[] = [track];
  for (const side of others) {
    // The hands on one prop keep their places on it, so they move as one body.
    let relation: Frame;
    if (held === undefined) {
      const first = wristAt(lead), second = wristAt(side);
      if (!first || !second) return motionFailure("motion.release", "reference", performer, "two entered wrists",
        "The paired swing has no departure pose.");
      relation = Rigid.prepareRelative(first)(second);
    } else {
      const other = secondMaterial(context, prior, row, side, held, time);
      if (!other.success) return other;
      const own = releaseMaterial(context, prior, row, { }, lead, held, start, time);
      if (!own.success) return own;
      relation = Rigid.prepareParent(other.value)(own.value);
    }
    tracks.push({
      performer, action, limb: `${side}Arm`, ...(held !== undefined && { held }), start, end: stop, keys: [delivery, time],
      at(at, owner) {
        const goal = track.at(at, owner);
        if (!goal.success || !goal.value) return goal;
        const { point: place, rotation: turn } = goal.value;
        if (!turn) return motionFailure("motion.release", "reference", performer, "an oriented lead hand",
          "The second hand cannot keep its place about a hand without an attitude.");
        const bend = bent(owner, side);
        if (!bend.success) return bend;
        const wrist: Frame = Rigid.prepareCompose({ position: place, rotation: turn })(relation);
        return { success: true, value: {
          point: wrist.position, rotation: wrist.rotation, bend: bend.value, reach: "exact",
        } };
      },
    });
  }
  return { success: true, value: { tracks, ...(prop !== undefined && { release: {
    row, prop, delivery, time, ...(body.sphere && { sphere: body.sphere }), ...(attitude && { attitude }),
  } }) } };
}
