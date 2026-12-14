import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IHumanGraspPlacement } from "./IHumanGraspPlacement";
import { graspPlacement } from "./graspPlacement";

/** Prepare wrist frames in the search's turn-major order for fixed targets. */
export function prepareHumanGraspPlacements(
  turns: readonly number[],
  tilts: readonly number[],
  at: (turn: number) => (tilt: number) => IAutoMovieMotionHumanHand.IWrist,
  initial?: IHumanGraspPlacement,
): readonly IHumanGraspPlacement[] {
  return turns.flatMap((turn) => {
    const goal = at(turn);
    return tilts.map((tilt) =>
      initial?.turn === turn && initial.tilt === tilt
        ? initial
        : graspPlacement(turn, tilt, goal(tilt)),
    );
  });
}
