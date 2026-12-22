import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanPartOf,
  IAutoMovieMotionHumanReachGoalStage as Stage,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IHandStage } from "./IHandStage";
import type { MeetingFrames } from "./MeetingFrames";
import { prepareHandStage } from "./prepareHandStage";
import { roundTripStage } from "./roundTripStage";
import { sameAuthoringValue } from "./sameAuthoringValue";

/**
 * Bind a hand goal that a stroke leaves and returns to.
 *
 * The far place is a hand goal of its own. What it leaves unstated, apart from an
 * offset, is as the near goal states it.
 */
export function prepareRepeatGoal(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  side: AutoMovieHumanSide,
  stage: Stage<string>,
  start: number,
  end: number,
  departure: number,
  enteredWrist: Frame | undefined,
  repeat: IAutoMovieMotionHumanPartOf["props"],
): IAutoMovieResult<IHandStage, IAutoMovieCompilerFinding, null> {
  const { stroke, count, envelope, effector } = repeat;
  const align = stage.goal.align ?? (stage.goal.target.type === "site" ? "contact" : "frame");
  const goal = { ...stage.goal, align };
  if (stroke.type !== "between" || envelope === "sine2" ||
      !sameAuthoringValue({ ...goal, ...stroke.from }, goal) ||
      !sameAuthoringValue(stroke.to.effector, goal.effector) ||
      (effector && !sameAuthoringValue(effector, goal.effector)))
    return motionFailure("motion.reach", "service", stroke.type, "a stroke of the same surface from the hand goal and back",
      "The stroke requires another path or effector.", [row.action, stage.start]);
  if (Number.isSafeInteger(count) && count > 0 && end > start) {
    // Valid repeated stroke.
  } else return motionFailure("motion.reach", "range", count, "positive cycles in an ordered window",
    "The repeated stroke has no finite traversal.", [row.action, stage.start]);
  const from = prepareHandStage(context, meetings, row, side, stage, start, end, departure, enteredWrist);
  if (!from.success) return from;
  const to = prepareHandStage(context, meetings, row, side,
    { ...stage, goal: { ...goal, offset: undefined, ...stroke.to } }, start, end, departure, enteredWrist);
  if (!to.success) return to;
  // A hand that lifts off in the attitude of its contact keeps the turn that it chose there.
  const free = stroke.to.align === undefined && stroke.to.freedom === undefined ? from.value.free : to.value.free;
  return { success: true, value: roundTripStage(from.value, { ...to.value, free }, count) };
}
