import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITrajectoryArmGoalContext } from "../arm-targeting/ITrajectoryArmGoalContext";
import { trajectoryArmGoal } from "../arm-placement/trajectoryArmGoal";

/**
 * Trajectory a law's moving arm goal (`trajectoryArmGoal`) at the law's own pace: the
 * fastest the law's goal moves its hand's site or any task point it limits over
 * the span (its contact surface and a held tool's points turned with the hand,
 * as a wrist's snap moves a grip and a blade's tip faster than the wrist), read
 * on a fine grid. That peak is the delivery or reach speed the law itself
 * declares by its goal, so the trajectory may move as fast as the law asks and no
 * faster, with no constant added.
 * Parameter context: The body and the pose the trajectory leaves from
 * (ITrajectoryArmGoalContext).
 * Parameter goals: The law's goal plan, whose posture writes the arm's goal.
 * Parameter side: The arm.
 * Parameter span: Where the goal is written: from its start through its reach to
 * the end.
 * Parameter paired: The other arm when both share one certified trajectory.
 * Returns: The traced plan.
 */
export function trajectoryArmAtPace(
  context: ITrajectoryArmGoalContext,
  goals: IAutoMovieMotionHumanActionPlan,
  side: AutoMovieHumanSide,
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
  paired?: AutoMovieHumanSide,
): IAutoMovieMotionHumanActionPlan {
  const pace: number = measurePace(
    goals,
    paired === undefined ? [side] : [side, paired],
    span,
  );
  return trajectoryArmGoal({
    context,
    plan: goals,
    side,
    span,
    pace: (): number => pace,
    ...(paired === undefined ? {} : { with: [{ side: paired }] }),
  });
}

/**
 * Read each posture once and track each arm's peak separately. A shared
 * trajectory takes the lower peak so that it keeps both arms' speed bounds.
 */
function measurePace(
  goals: IAutoMovieMotionHumanActionPlan,
  sides: readonly AutoMovieHumanSide[],
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
): number {
  const duration: number = span.end - span.start;
  const steps: number = Math.max(2, Math.ceil(duration * RATE));
  const arms: IArmPace[] = sides.map(
    (side: AutoMovieHumanSide): IArmPace => ({
      channel: side === "left" ? "leftArm" : "rightArm",
      previous: undefined,
      peak: 0,
    }),
  );
  for (let i: number = 0; i <= steps; ++i) {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = goals.posture(
      span.start + (duration * i) / steps,
    ).limbs;
    for (const arm of arms) {
      const goal: IAutoMovieHumanLimbGoal | undefined = limbs?.[arm.channel];
      const now: readonly IAutoMovieVector3[] | undefined =
        goal === undefined ? undefined : points(goal);
      const last: readonly IAutoMovieVector3[] | undefined = arm.previous;
      if (now !== undefined && last !== undefined && now.length === last.length)
        for (let k: number = 0; k < now.length; ++k)
          arm.peak = Math.max(
            arm.peak,
            (AutoMovieEngineVector3.distance(now[k]!, last[k]!) * steps) /
              duration,
          );
      arm.previous = now;
    }
  }
  return Math.min(...arms.map((arm: IArmPace): number => arm.peak));
}

/** The goal points and largest observed speed of one arm. */
interface IArmPace {
  channel: "leftArm" | "rightArm";
  previous: readonly IAutoMovieVector3[] | undefined;
  peak: number;
}

/**
 * Samples a second the goal's path is read at: well above the film rate, so a
 * stroke's peak is not stepped over.
 */
const RATE: number = 240;

/**
 * The points the goal moves: its site and every task point it limits (a held
 * tool's tip and its working line), each where the goal's rotation puts it. In
 * a rotating stroke the tool's points outrun the hand, and the arm's probes
 * move with them, so the law's pace is the fastest of all.
 */
function points(goal: IAutoMovieHumanLimbGoal): readonly IAutoMovieVector3[] {
  return [
    site(goal),
    ...(goal.rotation === undefined
      ? []
      : (goal.limits ?? []).map(
          (
            limit: NonNullable<IAutoMovieHumanLimbGoal["limits"]>[number],
          ): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(
              goal.point,
              AutoMovieEngineQuaternion.rotateVector(goal.rotation!, limit.contact),
            ),
        )),
  ];
}

/**
 * The goal's site: its contact surface where it names one, else its end joint.
 */
function site(goal: IAutoMovieHumanLimbGoal): IAutoMovieVector3 {
  return goal.contact === undefined || goal.rotation === undefined
    ? goal.point
    : AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
      );
}
