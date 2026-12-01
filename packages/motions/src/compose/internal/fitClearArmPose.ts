import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { trajectoryArmGoal } from "./trajectoryArmGoal";
import { FIT_CLEAR_ARM_POSE_STEP } from "./FIT_CLEAR_ARM_POSE_STEP";
import type { FitClearArmPoseVerdict } from "./FitClearArmPoseVerdict";
import type { IFitClearArmPoseProps } from "./IFitClearArmPoseProps";
import type { IFitClearArmPoseReach } from "./IFitClearArmPoseReach";

/*
 * Whether one posture's arm goals have a clear arm pose, judged by the arm
 * planner itself: the posture's goals for the arm (and for a second arm on the
 * same implement) are laid as a one-instant trajectory (`trajectoryArmGoal`) whose hold
 * is the goal, every term of the goal hard (its working point, its face, its
 * limits) and the planner's clearance against the body the judge. Either the
 * planner admits a pose, and its arms are the answer, or it refuses, and its
 * refusal, which names what holds the arm off, is the answer "no clear pose
 * here".
 *
 * The trajectory holds the goal from the action's start (`ready` at `start`) for
 * one frame step (`STEP`), the shortest span the planner lays, so no reach is
 * searched or judged: only where the arm can be decides. The hold is seeded
 * from the arms the posture's own limb fit gives, which reach the goal but may
 * pass through the body; the planner moves them clear or refuses. A caller
 * whose action reaches the goal from a known pose over a known time and returns
 * to it (`reach`) has the hold reached instead: from the arms of that pose,
 * over that time, held on its one instant and returned, paced as a minimum-jerk
 * movement over it, so the planner searches the hold's configurations from its
 * own starts as the action's trajectory does, and a pose the limb fit cannot turn
 * into is still found. The answer is read from the traced posture at the end
 * of the span, never from the request (`trajectoryArmGoalGoals`).
 *
 * A caller that places the body searches on this verdict (a stroke's address
 * moves the stance until its contact pose is clear); a law never catches the
 * refusal to carry on.
 * Parameter props: The body, the posture whose limbs write the arms' goals, the
 * arm, the second arm with its grasp, and the reach that comes to the hold.
 * Returns: The verdict: clear with the traced posture, or refused with the
 * planner's refusal.
 * When the posture writes no goal for a traced arm, or a
 * failure other than the planner's refusal.
 */
export function fitClearArmPose(
  props: IFitClearArmPoseProps,
): FitClearArmPoseVerdict {
  const sides: readonly AutoMovieHumanSide[] =
    props.second === undefined ? [props.side] : [props.side, props.second];
  function goal(side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
    const found: IAutoMovieHumanLimbGoal | undefined =
      props.posture.limbs[`${side}Arm`];
    if (found === undefined)
      throw new Error(`The posture writes no ${side}Arm goal to fit`);
    return found;
  }
  for (const side of sides) goal(side);
  const reach: IFitClearArmPoseReach | undefined = props.reach;
  const seed: IAutoMoviePose =
    reach?.entry ?? resolveHumanPosture(props.body, props.posture).pose;
  const ready: number = reach?.seconds ?? 0;
  const relax: number = reach === undefined ? FIT_CLEAR_ARM_POSE_STEP : ready;
  const end: number =
    reach === undefined ? FIT_CLEAR_ARM_POSE_STEP : ready + reach.back;
  const plan: IAutoMovieMotionHumanActionPlan = {
    duration: end,
    events: [],
    contacts: [],
    posture: (): IAutoMovieMotionHumanPosture => props.posture,
  };
  // A stated reach and its return are paced as minimum-jerk movements over
  // their times: each peak is 15/8 of its mean speed over the farthest
  // wrist's travel, the same travel either way.
  const pace: number | undefined =
    reach === undefined ? undefined : paceOf(reach);
  function paceOf(stated: IFitClearArmPoseReach): number {
    const wrists: IAutoMovieResolvedBones = poseBones(
      props.body,
      stated.entry,
      sides
        .map((side: AutoMovieHumanSide): AutoMovieHumanoidBone => `${side}Hand`)
        .filter(
          (
            value: AutoMovieHumanoidBone,
            at: number,
            list: readonly AutoMovieHumanoidBone[],
          ): boolean => list.indexOf(value) === at,
        ),
    );
    return Math.max(
      ...sides.map(
        (side: AutoMovieHumanSide): number =>
          ((15 / 8) *
            AutoMovieEngineVector3.distance(
              goal(side).point,
              wrists[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldPosition,
            )) /
          Math.min(stated.seconds, stated.back),
      ),
    );
  }
  try {
    const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
      context: { body: props.body, entry: { pose: seed } },
      plan,
      side: props.side,
      span: { start: 0, ready, relax, end },
      ...(pace === undefined ? {} : { pace: (): number => pace }),
      ...(props.grasp === undefined ? {} : { grasp: props.grasp }),
      ...(props.second === undefined
        ? {}
        : {
            with: [
              {
                side: props.second,
                ...(props.grasp === undefined ? {} : { grasp: props.grasp }),
              },
            ],
          }),
    });
    return {
      success: true,
      posture: traced.posture(relax),
    };
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal)
      return { success: false, refusal: error };
    throw error;
  }
}
