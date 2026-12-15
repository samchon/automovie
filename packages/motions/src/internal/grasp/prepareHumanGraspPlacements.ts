import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IHumanGraspPlacement } from "./IHumanGraspPlacement";
import { graspPlacement } from "./graspPlacement";

/** Prepare wrist frames in the search's turn-major order for fixed targets. */
export function prepareHumanGraspPlacements(
  turns: readonly number[],
  tilts: readonly number[],
  at: (turn: number) => (tilt: number) => IAutoMovieMotionHumanHand.IWrist,
  previous: readonly IHumanGraspPlacement[] = [],
): readonly IHumanGraspPlacement[] {
  return turns.flatMap((turn: number): IHumanGraspPlacement[] => {
    let goal: ReturnType<typeof at> | undefined;
    return tilts.map((tilt: number): IHumanGraspPlacement => {
      const known: IHumanGraspPlacement | undefined = previous.find(
        (p: IHumanGraspPlacement): boolean => p.turn === turn && p.tilt === tilt,
      );
      if (known !== undefined) return known;
      goal ??= at(turn);
      return graspPlacement(turn, tilt, goal(tilt));
    });
  });
}
