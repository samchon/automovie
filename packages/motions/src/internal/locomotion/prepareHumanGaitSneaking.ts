import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

import { walkWalking } from "../../compose/locomotion/walkWalking";
import { HUMAN_GAIT_SNEAK } from "./HumanGait";

/*
 * The sneak's slow short steps with the arms held close (`HumanGait.SNEAK`),
 * with what the variant adds: its pelvis drop or its raised heels.
 */
export function prepareHumanGaitSneaking(
  variant: Partial<IAutoMovieMotionHumanWalkGait>,
): IAutoMovieMotionHumanWalkGait {
  const walking: IAutoMovieMotionHumanWalkGait = walkWalking(
    HUMAN_GAIT_SNEAK.froude,
  );
  return {
    ...walking,
    step: (froude: number): number =>
      HUMAN_GAIT_SNEAK.step * walking.step(froude),
    arms: HUMAN_GAIT_SNEAK.arms,
    ...variant,
  };
}
