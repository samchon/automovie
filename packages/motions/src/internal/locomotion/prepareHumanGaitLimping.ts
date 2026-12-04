import type {
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { walkWalking } from "../../compose/locomotion/walkWalking";
import { HUMAN_GAIT_LIMP } from "./HumanGait";

/*
 * The limp's slow walk on shortened steps, the spared leg stood on briefly
 * (`HumanGait.LIMP`); the right leg spared when the parameters name none.
 */
export function prepareHumanGaitLimping(
  params: IAutoMovieMotionHumanGait.ILimp,
): IAutoMovieMotionHumanWalkGait {
  const walking: IAutoMovieMotionHumanWalkGait = walkWalking(
    HUMAN_GAIT_LIMP.froude,
  );
  return {
    ...walking,
    step: (froude: number): number =>
      HUMAN_GAIT_LIMP.step * walking.step(froude),
    limp: { side: params.side ?? "right", share: HUMAN_GAIT_LIMP.share },
  };
}
