import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_PLANNED_STEP } from "./HUMAN_ARM_PLANNED_STEP";
import { humanArmPlannedPlanned } from "../../compose/internal/humanArmPlannedPlanned";

/*
 * Whether the arms can hold at one instant: the trajectory's own still problem
 * there (`HumanArmSeed.held`), on the bases, sites and starts the trajectory
 * would read at that instant (`planned` with `still`), so what a law admits
 * by it is what the trajectory can place.
 * Parameter body: The body.
 * Parameter still: The arms and the instant.
 * Returns: The reader, at the prefix posture at any time, the arms' goals read
 * off it, of whether a configuration holds every hand on its site with every arm
 * clear there.
 */
export function prepareHumanArmPlannedStands(
  body: IAutoMovieMotionHumanBody,
  still: IHumanArmPlannedStill,
): (before: IAutoMovieMotionHumanActionPlan["posture"]) => boolean {
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: still.time - STEP,
    ready: still.time,
    relax: still.time,
    end: still.time + STEP,
  };
  // A plan only reads its carries: the one list written is a group's own
  // (`humanArmCarryCarried`), which no still check is given.
  const carries: IAutoMovieMotionHumanArmPlanned.IPlanned[] = still.carries.map(
    (
      c: IAutoMovieMotionHumanArmPlanned.IPlanned,
    ): IAutoMovieMotionHumanArmPlanned.IPlanned => ({ ...c, span }),
  );
  return (before: IAutoMovieMotionHumanActionPlan["posture"]): boolean => {
    try {
      humanArmPlannedPlanned(
        body,
        span,
        carries,
        before,
        undefined,
        undefined,
        true,
      );
      return true;
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return false;
      throw error;
    }
  };
}

/*
 * One instant of a hold to check: the arms holding there and the second.
 */
interface IHumanArmPlannedStill {
  /*
   * The arms, each with its goal on its hold at the second.
   */
  carries: readonly IAutoMovieMotionHumanArmPlanned.IPlanned[];

  /*
   * The instant's time, seconds, the plan's own.
   */
  time: number;
}

/*
 * The spacing of the trajectory's waypoints, seconds at most: the frame grid
 * (`HUMAN_ARM_TRAJECTORY_STEP`).
 */
const STEP: number = HUMAN_ARM_PLANNED_STEP;
