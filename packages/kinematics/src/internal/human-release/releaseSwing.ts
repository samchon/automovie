import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryInterpolationOperations as Interpolation,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IArmSwivelKey } from "../human-goals/IArmSwivelKey";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { goalFrame } from "../human-goals/goalFrame";
import { prepareReach } from "../human-goals/prepareReach";
import { rotateSwivelPole } from "../human-goals/rotateSwivelPole";
import { solveArmSwivelConstraint } from "../human-goals/solveArmSwivelConstraint";
import { heldMaterial } from "../human-held-reach/heldMaterial";
import { motionFailure } from "../motion/motionFailure";
import type { IRelease } from "../projectile-flight/IRelease";
import { prepareLaunch } from "../projectile-flight/prepareLaunch";
import type { IReleaseSwing } from "./IReleaseSwing";
import { followCurve } from "./followCurve";

export function releaseSwing(
  context: IGoalContext,
  prior: Reader,
  row: Reader.IAction,
  props: IRelease["props"],
  releases: ReadonlyMap<string, Pick<IRelease, "time">>,
): IAutoMovieResult<IReleaseSwing, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { prop, swing, sides, aim } = props;
  const side = sides[0];
  if (!swing || prop === undefined || !side || sides.length !== 1 || props.from || props.start !== undefined ||
      aim.type === "inherit" || aim.type === "rebound")
    return motionFailure("motion.release", "service", action, "a direct, aimed swing with one held prop",
      "The swing needs another material or launch law.");
  const { point, follow, stages } = swing;
  if (!point || !follow || follow.from)
    return motionFailure("motion.release", "service", action, "a release frame and forward travel",
      "No law determines the missing release pose or stopping distance.", ["swing"]);
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start = times.get(swing.start), time = times.get(props.time), end = times.get(swing.end);
  if (start === undefined || time === undefined || end === undefined ||
      !(row.interval.start <= start &&
        start < time &&
        time <= row.interval.end &&
        time < end))
    return motionFailure("motion.release", "timing", props.time, "a played delivery before recovery",
      "The release is missing or outside its swing.", ["time"]);
  const material = heldMaterial(
    context,
    row,
    side,
    {
      type: "goal",
      start: swing.start,
      goal: { effector: { type: "held", prop }, target: point },
    },
    start,
    time,
  );
  if (!material.success) return material;
  const body = context.props.bodies?.get(prop);
  if (!body) return motionFailure("motion.release", "reference", prop, "a retained flight body",
    "The material origin must be known before aiming.", ["prop"]);
  if (body.body?.drag && aim.type !== "velocity")
    return motionFailure("motion.release", "service", prop, "a drag-free aim or a measured launch velocity",
      "The inverse launch law assumes constant acceleration.", ["aim"]);
  const instant: Reader.IInstant = { filmSecond: time, side: "left" };
  const actor = context.base(performer, instant);
  if (!actor) return motionFailure("motion.release", "reference", performer, "a placed performer",
    "The release has no incoming base pose.");
  const mark = goalFrame(context, point, instant, actor);
  if (!mark.success) return mark;
  const frame = swing.landmark === "wrist"
    ? Rigid.prepareCompose(mark.value)(material.value)
    : mark.value;
  const launch = prepareLaunch(
    { row, props, prop, time, frame },
    prior,
    releases,
    body.sphere,
  );
  if (!launch.success) return launch;
  const { velocity } = launch.value;
  const speed: number = Math.hypot(velocity.x, velocity.y, velocity.z);
  const distance = goalFrame(
    context,
    {
      type: "proportional",
      of: {
        type: "world",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: Q.identity(),
        },
      },
      z: follow,
    },
    instant,
    actor,
  );
  if (!distance.success) return distance;
  const onward = followCurve(speed, distance.value.position.z, end - time);
  if (!onward) return motionFailure("motion.release", "range", prop, "positive speed and follow-through",
    "The hand cannot follow the release over the requested distance and time.", ["swing", "follow"]);

  let windup: IGoalTrack | undefined;
  let delivery: number = start;
  let entered: Frame;
  const last = stages?.at(-1);
  if (stages && last?.type === "goal") {
    const leave = last.end ?? last.start;
    const stop = times.get(leave);
    if (stop === undefined || !(start < stop && stop < time) ||
        (swing.back !== undefined &&
          !stages.some((stage) => stage.type === "goal" && stage.start === swing.back)))
      return motionFailure("motion.release", "timing", leave, "an ordered wind-up before delivery",
        "The throw has no time to leave its last stage.", ["swing", "stages"]);
    delivery = stop;
    const reach = prepareReach(
      context,
      new Map(),
      { ...row, interval: { start, end: stop } },
      { side, start: swing.start, stages },
    );
    if (!reach.success) return reach;
    windup = reach.value;
    const at: Reader.IInstant = { filmSecond: stop, side: "left" };
    const owner = context.base(performer, at);
    if (!owner) return motionFailure("motion.release", "reference", performer, "a posed wind-up",
      "The final stage has no base pose.");
    const goal = windup.at(at, owner);
    if (!goal.success) return goal;
    if (!goal.value?.rotation) return motionFailure("motion.release", "reference", prop,
      "a wrist frame before delivery", "The final stage has no resolved attitude.");
    entered = { position: goal.value.point, rotation: goal.value.rotation };
  } else {
    if (last || swing.back !== undefined)
      return motionFailure("motion.release", "service", action, "a placed wind-up goal",
        "A stroke or an unplaced wind-up has no departure frame.", ["swing", "back"]);
    const owner = context.base(
      performer,
      start > 0 ? { filmSecond: start, side: "left" } : { filmSecond: start },
    );
    const wrist = owner?.bones?.[Index[`${side}Hand`]];
    if (!wrist || !owner) return motionFailure("motion.release", "reference", performer, "the entered wrist",
      "The swing has no departure pose.");
    entered = Rigid.prepareCompose(owner.root)(Rigid.bone(wrist));
  }
  // Drake a09e1934 math/rigid_transform.h:738-771,809-817 and
  // math/test/rigid_transform_test.cc:431-472. Interpolate the flight
  // material point in world space before inverting the rigid attachment.
  const centre: Vector = body.sphere?.centre ?? { x: 0, y: 0, z: 0 };
  const contact = Rigid.preparePoint(material.value)(centre);
  const attachment: Frame = {
    position: contact,
    rotation: material.value.rotation,
  };
  const parent = Rigid.prepareParent(attachment);
  const from: Frame = Rigid.prepareCompose(entered)(attachment);
  const to: Vector = Rigid.preparePoint(frame)(centre);
  const position = V.prepareLerp(from.position, to);
  const rotation = Q.prepareSlerp(from.rotation, frame.rotation);
  const duration: number = time - delivery;
  const direction: Vector = {
    x: velocity.x / speed,
    y: velocity.y / speed,
    z: velocity.z / speed,
  };
  if (
    Math.abs(speed * duration) === Infinity ||
    Math.abs(V.distance(from.position, to)) === Infinity
  )
    return motionFailure("motion.release", "range", prop, "a representable delivery",
      "The stroke exceeds the world coordinate range.");

  // Drake a09e1934 common/trajectories/piecewise_polynomial.cc:942-977,
  // test/piecewise_polynomial_generation_test.cc:469-497. Ease orientation
  // to rest at release so every point has the same instantaneous velocity.
  const delivered = (second: number): Frame => {
    if (second >= time) return {
      position: V.addScaled(to, direction, onward(second - time)), rotation: frame.rotation,
    };
    const [, , share, tangent] = Interpolation.cubicHermiteBasis(
      (second - delivery) / duration,
      0,
    );
    return {
      position: V.addScaled(position(share), velocity, duration * tangent),
      rotation: rotation(share),
    };
  };
  const stop: number = Math.min(end, row.interval.end);
  let swivelDegrees = 0;
  const rig = context.rigs.get(performer);
  if (rig?.human && rig.skeleton && rig.resolve) {
    const sampleTimes = [
      delivery,
      delivery + duration * 0.5,
      time,
      ...(stop > time ? [time + (stop - time) * 0.5, stop] : []),
    ];
    const swivelKeys: IArmSwivelKey[] = [];
    for (const sampleTime of sampleTimes) {
      const sampleInstant: Reader.IInstant = sampleTime === stop && stop > delivery
        ? { filmSecond: sampleTime, side: "left" }
        : { filmSecond: sampleTime };
      const sampleActor = context.base(performer, sampleInstant);
      if (!sampleActor?.bones) continue;
      const sampleWrist = parent(delivered(sampleTime));
      swivelKeys.push({
        instant: sampleInstant,
        owner: sampleActor,
        wrist: () => ({ success: true, value: sampleWrist }),
        ...(sampleTime <= time ? { contact } : {}),
      });
    }
    if (swivelKeys.length > 0) {
      const solved = solveArmSwivelConstraint({
        rig,
        row,
        side,
        keys: swivelKeys,
      });
      if (solved.success) swivelDegrees = solved.value.swivelDegrees;
    }
  }
  const track: IGoalTrack = {
    performer, action, limb: `${side}Arm`, held: prop, start, end: stop, regularAt: time,
    at(at, owner) {
      const t = at.filmSecond;
      if (t < start || t > stop) return { success: true, value: null };
      if (windup && (t < delivery || (t === delivery && at.side === "left")))
        return windup.at(at, owner);
      const elbow = owner.bones?.[Index[`${side}LowerArm`]];
      if (!elbow) return motionFailure("motion.release", "reference", performer, "a posed elbow",
        "The delivery has no bend plane.");
      const wrist = parent(delivered(t));
      if (Math.abs(wrist.position.x) === Infinity || Math.abs(wrist.position.y) === Infinity ||
          Math.abs(wrist.position.z) === Infinity || Math.abs(wrist.rotation.x) === Infinity ||
          Math.abs(wrist.rotation.y) === Infinity || Math.abs(wrist.rotation.z) === Infinity ||
          Math.abs(wrist.rotation.w) === Infinity)
        return motionFailure("motion.release", "range", prop, "a representable wrist frame",
          "The placed delivery exceeds the coordinate range.");
      const bend = rotateSwivelPole(owner, side, wrist.position, swivelDegrees)
        ?? Rigid.preparePoint(owner.root)(elbow.worldPosition);
      return { success: true, value: {
        point: wrist.position, rotation: wrist.rotation, bend, reach: "exact",
        ...(t <= time && { contact }),
      } };
    },
  };
  return {
    success: true,
    value: {
      track,
      prop,
      centre,
      time,
      delivery,
      velocity,
      point: to,
    },
  };
}
