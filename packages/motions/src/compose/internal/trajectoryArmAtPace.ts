import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { trajectoryArmGoal } from "./trajectoryArmGoal";
import type { ITrajectoryArmGoalContext } from "./ITrajectoryArmGoalContext";

/*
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
  const speed: number = peak(goals, side, span);
  const pace: number =
    paired === undefined ? speed : Math.min(speed, peak(goals, paired, span));
  return trajectoryArmGoal({
    context,
    plan: goals,
    side,
    span,
    pace: (): number => pace,
    ...(paired === undefined ? {} : { with: [{ side: paired }] }),
  });
}

/*
 * The arm's measured goal speed. A shared trajectory uses the lower of its
 * arms' ceilings so that grouping cannot increase either arm's bound.
 */
function peak(
  goals: IAutoMovieMotionHumanActionPlan,
  side: AutoMovieHumanSide,
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
): number {
  const left: boolean = side === "left";
  const steps: number = Math.max(2, Math.ceil((span.end - span.start) * RATE));
  const read: readonly (readonly IAutoMovieVector3[] | undefined)[] =
    Array.from(
      { length: steps + 1 },
      (_unused: unknown, i: number): readonly IAutoMovieVector3[] | undefined => {
        const limbs: IAutoMovieMotionHumanPosture["limbs"] | undefined =
          goals.posture(
            span.start + ((span.end - span.start) * i) / steps,
          ).limbs;
        const goal: IAutoMovieHumanLimbGoal | undefined = left
          ? limbs?.leftArm
          : limbs?.rightArm;
        return goal === undefined ? undefined : points(goal);
      },
    );
  return read.reduce(
    (
      most: number,
      now: readonly IAutoMovieVector3[] | undefined,
      i: number,
    ): number => {
      const last: readonly IAutoMovieVector3[] | undefined = read[i - 1];
      return now === undefined ||
        last === undefined ||
        now.length !== last.length
        ? most
        : now.reduce(
            (inner: number, p: IAutoMovieVector3, k: number): number =>
              Math.max(
                inner,
                (AutoMovieEngineVector3.distance(p, last[k]!) * steps) /
                  (span.end - span.start),
              ),
            most,
          );
    },
    0,
  );
}

/*
 * Samples a second the goal's path is read at: well above the film rate, so a
 * stroke's peak is not stepped over.
 */
const RATE: number = 240;

/*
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

/*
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
