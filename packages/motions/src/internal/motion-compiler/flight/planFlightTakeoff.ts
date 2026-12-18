import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { HUMAN_FOOT_ROTATION_PITCH } from "../../foot-support/HUMAN_FOOT_ROTATION_PITCH";
import { prepareHumanLowestSole } from "../../foot-support/prepareHumanLowestSole";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { JUMP_PUSH_DESCENT } from "../../jump/JUMP_PUSH_DESCENT";
import { JUMP_PUSH_HEEL } from "../../jump/JUMP_PUSH_HEEL";
import { JUMP_PUSH_SPEED_LIMIT } from "../../jump/JUMP_PUSH_SPEED_LIMIT";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { prepareHumanPostureShort } from "../../jump/prepareHumanPostureShort";
import { humanBeneathPosed } from "../../reference-frames/humanBeneathPosed";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { prepareHumanTrunkCrouchRetreat } from "../../trunk-crouch/prepareHumanTrunkCrouchRetreat";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHipJoints } from "../../rider-placement/equestrian/prepareHipJoints";
import type { IFlightTakeoffPlan } from "./IFlightTakeoffPlan";
import type { IFlightTakeoffWindow } from "./IFlightTakeoffWindow";
import { admitFlightTakeoffEntry } from "./admitFlightTakeoffEntry";
import { prepareFlightCoursePush } from "./prepareFlightCoursePush";
import { prepareFlightLaunch } from "./prepareFlightLaunch";

/**
 * Plan a two-foot push from the entered stance and the takeoff's declarations
 * alone, so the flight's clock and the push read one release: the root and its
 * velocity as the last foot leaves, and the crouch the push lowers into.
 *
 * The push lowers for `descent` of its seconds and propels for the rest along a
 * stationary-start quintic, whose speed stays one-signed up to
 * `JUMP_PUSH_SPEED_LIMIT` times its mean (AutoMovie eb9a001c, compose/airborne).
 * It leaves at the launch's velocity with the heels raised `heel` degrees about
 * the balls, which stay on the support, and the hips ahead of the feet by the
 * level speed's least course `u P / K`. The legs keep their standing span from
 * the raised ankles, so the root rises by the heel's lift less what that lean
 * costs, by Pythagoras on the span. A launch steeper than the crouch can supply
 * is refused; an unauthored `depth` deepens to what the push needs.
 *
 * @param window The push's start, its lowest instant when declared and the
 *   second the feet leave, action seconds.
 * @param path The takeoff's axis in the authoring tree, for refusals.
 */
export function planFlightTakeoff(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ITakeoff<string>,
  window: IFlightTakeoffWindow,
  path: string,
): IAutoMovieResult<IFlightTakeoffPlan, IAutoMovieMotionError, null> {
  const { body } = context;
  const { start, time } = window;
  const depth: number = props.depth ?? 70;
  const heel: number = props.heel ?? JUMP_PUSH_HEEL;
  for (const [axis, value, minimum, maximum, open] of [
    ["time", time, start, null, "minimum"],
    ["depth", depth, 0, 130, undefined],
    ["heel", heel, 0, 45, "minimum"],
  ] as const) {
    const admitted = admitHumanNumericRange(`${path}.${axis}`, value, {
      kind: "range",
      minimum,
      maximum,
      unit: axis === "time" ? "s" : "deg",
      ...(open === undefined ? {} : { open }),
    });
    if (!admitted.success) return admitted;
  }
  if (props.feet !== "both")
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.feet`,
      value: props.feet,
      feasible: { kind: "alternatives", values: ["both"] },
      reason: "the compiler has no service yet for a push off one foot",
      fix: "push off both feet",
    }, context.offset + start);
  if (props.give !== undefined || props.support !== undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.${props.give !== undefined ? "give" : "support"}`,
      value: undefined,
      reason: "the compiler has no service yet for a push off a named or giving support",
      fix: "push off the rigid support the feet stand on",
    }, context.offset + start);
  const seconds: number = time - start;
  const entered = admitFlightTakeoffEntry(context, seconds, start);
  if (!entered.success) return entered;
  const share: number = window.lowest === undefined
    ? props.descent ?? JUMP_PUSH_DESCENT
    : (window.lowest - start) / seconds;
  const lowered = admitHumanNumericRange(`${path}.descent`, share, {
    kind: "range", minimum: 0, maximum: 1, unit: "", open: "both",
  });
  if (!lowered.success) return lowered;
  const propulsion: number = seconds * (1 - share);
  const lead: number = propulsion / JUMP_PUSH_SPEED_LIMIT;
  const entry: IAutoMovieMotionHumanPosture = humanBeneathPosed(
    context.entry.pose,
    context.entry.posture,
  );
  const heading: IAutoMovieQuaternion = humanPostureHeading(entry);
  const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = prepareHipJoints(body)(
    entry.root,
    heading,
    entry.joints.hips,
  );
  const feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    context.entry.feet;
  // The ankle's rise as the heel lifts about the ball, which stays put.
  const lift: number = Math.min(...(["left", "right"] as const).map(
    (side: AutoMovieHumanSide): number => {
      const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
      const { rotation } = feet[side];
      const raised: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        rotation,
        HUMAN_FOOT_ROTATION_PITCH(heel),
      );
      return (
        AutoMovieCoreQuaternion.rotateVector(rotation, ball).y -
        AutoMovieCoreQuaternion.rotateVector(raised, ball).y
      );
    },
  ));
  const span: number = Math.min(
    hips.left.y - feet.left.ankle.y,
    hips.right.y - feet.right.ankle.y,
  );
  let velocity: IAutoMovieVector3;
  let ahead: number;
  let raised: number;
  let launchStage: Pick<IAutoMovieResult<unknown, IAutoMovieMotionError>, "warnings"> | undefined;
  if ("type" in props.launch && props.launch.type === "course") {
    const course: ReturnType<typeof prepareFlightCoursePush> = prepareFlightCoursePush(
      context,
      props.launch,
      `${path}.launch`,
      lead,
      span,
      lift,
    );
    if (!course.success) return course;
    launchStage = course;
    velocity = course.value.velocity;
    ahead = course.value.ahead;
    raised = course.value.raised;
  } else {
    const launched: ReturnType<typeof prepareFlightLaunch> = prepareFlightLaunch(
      context,
      props.launch,
      lead,
      context.entry.velocity.linear,
      time,
      `${path}.launch`,
    );
    if (!launched.success) return launched;
    launchStage = launched;
    velocity = launched.value;
    ahead = 0;
    raised = 0;
  }
  const upward = admitHumanNumericRange(`${path}.launch.y`, velocity.y, {
    kind: "range", minimum: 0, maximum: null, unit: "m/s", open: "minimum",
  });
  if (!upward.success) return upward;
  const level: number = Math.hypot(velocity.x, velocity.z);
  const leaning = admitHumanNumericRange(`${path}.launch`, level, {
    kind: "range",
    minimum: 0,
    maximum: (JUMP_PUSH_SPEED_LIMIT * span) / propulsion,
    unit: "m/s",
  });
  if (!leaning.success) return leaning;
  if (!("type" in props.launch && props.launch.type === "course")) {
    ahead = level * lead;
    raised = lift - (span - Math.sqrt(span * span - ahead * ahead));
  }
  // The propulsion's rise at the quintic's speed limit, from the crouch.
  const required: number = velocity.y * lead - raised;
  const shorten: ReturnType<typeof prepareHumanPostureShort> = prepareHumanPostureShort(body);
  const capacity = (knee: number): number => {
    const drop = shorten(knee);
    return Math.min(drop(hips.left, feet.left.ankle), drop(hips.right, feet.right.ankle));
  };
  const preferred: number = capacity(depth);
  if (preferred <= 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.depth`,
      value: depth,
      reason: `a crouch of ${depth} degrees does not lower the hips over the feet`,
      fix: "bend the knees further",
    }, context.offset + start, entry.root);
  const deepest: number = props.depth === undefined ? capacity(130) : preferred;
  if (required > deepest)
    return refuseHumanMotion({
      kind: "reach",
      axis: `${path}.launch.y`,
      value: velocity.y,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: (JUMP_PUSH_SPEED_LIMIT * Math.max(0, deepest + raised)) / propulsion,
        unit: "m/s",
        open: "minimum",
      },
      reason: `the push needs ${required.toFixed(3)} m of travel from its crouch, but the legs can lower the hips ${deepest.toFixed(3)} m`,
      fix: "lower the launch, lengthen the push or allow a deeper crouch",
    }, context.offset + start, entry.root);
  const toward: IAutoMovieVector3 = level === 0
    ? { x: 0, y: 0, z: 0 }
    : { x: velocity.x / level, y: 0, z: velocity.z / level };
  const position: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    AutoMovieCoreVector3.addScaled(entry.root, toward, ahead),
    { x: 0, y: raised, z: 0 },
  );
  // The balls stay on the support as the feet leave, so the release's lowest
  // sole point lies on the entered support.
  const lowest: IAutoMovieVector3 = prepareHumanLowestSole(body)(
    preparePoseBones(body)(context.entry.pose),
  );
  // A crouch the flat feet cannot hold with the shanks within the ankles'
  // dorsiflexion sends the hips back over the heels (`bendLowerRetreat`).
  const sunk: IAutoMovieVector3 = {
    ...entry.root,
    y: entry.root.y - Math.max(preferred, required),
  };
  const retreat: number = prepareHumanTrunkCrouchRetreat(body, ["left", "right"])(
    { ...entry, root: sunk },
    feet,
  );
  if (!Number.isFinite(retreat))
    return refuseHumanMotion({
      kind: "reach",
      axis: `${path}.depth`,
      value: depth,
      reason: "no crouch of the hips behind the knees keeps the flat feet within the ankles' range",
      fix: "crouch less deep",
    }, context.offset + start, entry.root);
  const back: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.yaw,
  })({ x: 0, y: 0, z: -retreat });
  return withContactWarnings({
    success: true,
    value: {
      release: { position, velocity, lowest },
      entry,
      // An unauthored crouch goes as deep as the push needs, and no shallower
      // than its own default.
      down: AutoMovieCoreVector3.add(sunk, back),
      descent: seconds - propulsion,
      propulsion,
      heel,
      feet,
      supports: entered.value,
    },
  }, entered, launchStage);
}
