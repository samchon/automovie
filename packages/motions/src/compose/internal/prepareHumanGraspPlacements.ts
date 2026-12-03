import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IHumanGraspPlacement } from "./IHumanGraspPlacement";
import { graspPlacement } from "./graspPlacement";

/** Prepare wrist frames in the search's turn-major order for fixed targets. */
export function prepareHumanGraspPlacements(
  turns: readonly number[],
  tilts: readonly number[],
  at: (turn: number) => (tilt: number) => IAutoMovieMotionHumanHand.IWrist,
): readonly IHumanGraspPlacement[] {
  return turns.flatMap((turn) => {
    const goal = at(turn);
    return tilts.map((tilt) => graspPlacement(turn, tilt, goal(tilt)));
  });
}
