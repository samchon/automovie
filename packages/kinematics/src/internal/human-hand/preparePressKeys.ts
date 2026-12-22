import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import { prepareDigitSolver } from "../human-digit/prepareDigitSolver";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { goalFrame } from "../human-goals/goalFrame";
import { motionFailure } from "../motion/motionFailure";
import { handPrecision } from "./handPrecision";
import type { prepareHandKeys } from "./prepareHandKeys";

/**
 * Fit simultaneous presses on the wrist supplied by the underlying reach.
 *
 * @param contacts What the performers touch, to which this adds every pressed site.
 */
export function preparePressKeys(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "pressSites" }>["props"],
  side: AutoMovieHumanSide,
  times: ReadonlyMap<string, number>,
  entry: Reader.ISubject,
  entered: readonly IAutoMovieJointPose[],
  contacts: Reader.IContact[],
): ReturnType<typeof prepareHandKeys> {
  const { performer, action } = row;
  const rig = context.rigs.get(performer);
  const first = props.contacts[0];
  if (!rig?.skeleton || !first || typeof first.time !== "string" ||
      typeof first.hold !== "string" || typeof first.rest !== "string")
    return motionFailure("motion.hand", "timing", action, "a timed press, hold and return",
      "The fixed wrist needs explicit contact boundaries.", [action, "contacts"]);
  // Every contact states its instants, so nothing is counted, waited for or brought back.
  for (const field of ["time", "end"] as const) if (props[field] !== undefined)
    return motionFailure("motion.hand", "service", props[field], "contacts that state their own instants",
      "The arms are kept, so no hand leaves or returns and no seconds are counted.", [action, field]);
  const waiting: number = props.contacts.findIndex(({ after }) => after !== undefined);
  if (waiting >= 0) return motionFailure("motion.hand", "service", waiting, "a press at its stated instant",
    "A press with a stated instant has no wait before it.", [action, "contacts", waiting, "after"]);
  const precision = row.defaults.some((item) => item.key === "contact.point") ? handPrecision(row) : undefined;
  if (precision && !precision.success) return precision;
  const tolerance = precision?.value.metres ?? Film.FILM_SITE;
  const keys: IAutoMovieMotionHumanPartPoseKeys.IKey<string>[] = [];
  const solvers = new Map<string, NonNullable<ReturnType<typeof prepareDigitSolver>["value"]>>();
  // The arm arrives with the fingers already spanning the chord. Blend
  // from the entered fingers during approach, before the first key moves.
  const approach = (times.get("start") ?? row.entry) < (times.get(props.start) ?? row.entry);
  if (approach) keys.push({ time: "start", stop: true, posture: {
    root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints: {},
  } });
  const anchors = [props.start, first.time];
  if (times.get(first.hold) !== times.get(first.time)) anchors.push(first.hold);
  anchors.push(first.rest);
  for (const time of anchors) {
    const second = times.get(time);
    if (second === undefined || second > row.interval.end)
      return motionFailure("motion.hand", "timing", time, "a visible press key",
        "The press key is outside the action.", [action, time]);
    const instant: Reader.IInstant = { filmSecond: second, side: second === row.interval.end ? "left" : "right" };
    const actor = time === props.start ? entry : context.base(performer, instant);
    if (!actor) return motionFailure("motion.hand", "reference", performer, "a posed wrist",
      "The pressing hand cannot read its carrier.", [action, time]);
    const pose = {
      skeleton: rig.skeleton.id,
      root: { translation: actor.root.position, rotation: actor.root.rotation, scale: { x: 1, y: 1, z: 1 } },
      joints: [...(actor.motion?.pose.joints ?? entered)],
    };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const [index, contact] of props.contacts.entries()) {
      const { digit, target, travel } = contact;
      const path = [action, "contacts", index];
      if (digit && "type" in target && target.type !== "string" && contact.drive === undefined &&
          (contact.side ?? side) === side && contact.touch === props.start && contact.time === first.time &&
          contact.hold === first.hold && contact.rest === first.rest && travel !== undefined &&
          travel >= 0) {
        // Valid timed chord contact on fixed wrist.
      } else return motionFailure("motion.hand", "service", index, "one timed chord on a fixed wrist",
        "The contact requires a separate choice, clock or articulation.", path);
      const goal = goalFrame(context, target, instant, actor);
      if (!goal.success) return goal;
      let solve = solvers.get(digit);
      if (!solve) {
        const fitted = prepareDigitSolver(rig, side, digit, tolerance);
        if (!fitted.success) return fitted;
        solve = fitted.value;
        solvers.set(digit, solve);
      }
      // The key travels along local -Y. Pressing leaves the fingertip free to roll.
      const point = time === first.time || time === first.hold
        ? Rigid.preparePoint(goal.value)({ x: 0, y: -travel, z: 0 }) : goal.value.position;
      // A finger that cannot come to the key stops where it is nearest. The contact audit measures it.
      for (const joint of solve(pose, point).joints) {
        if (joints[joint.bone]) return motionFailure("motion.hand", "duplicate", digit, "one contact per digit",
          "Two keys claim the same finger.", path);
        joints[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
      }
    }
    keys.push({ time, stop: true, posture: {
      root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints,
    } });
  }
  const track = poseKeys(row, { frame: "entry", channels: [`${side}Hand`], keys },
    entry.root, entered, rig.parents.keys(), Sampling.prepareMinimumJerk());
  // Detect division overflow in digit rate computation.
  if (!track || [...track.rates.values()].some((rate) => Math.abs(rate) === Infinity))
    return motionFailure("motion.hand", "timing", action, "ordered press boundaries",
      "The chord has no representable downstroke or return.", [action, "contacts"]);
  for (const { digit, target } of props.contacts) {
    if (!digit || !("type" in target) || target.type !== "site" || target.entity === undefined ||
        context.actors.has(target.entity)) continue;
    contacts.push({ performer, action, start: times.get(props.start)!, end: times.get(first.rest)!,
      counterpart: target.entity, kind: "bear", load: 0, part: `${side}Hand`,
      region: `${digit}${side === "left" ? "Left" : "Right"}`,
      support: { kind: "prop", subject: target.entity, point: target.site, carries: false } });
  }
  return { success: true, value: track };
}
