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
  // A grip choice may contribute just its declared wrist. A pickup can
  // widen a whole family, retaining the first match for each exact pair.
  const single: IHumanGraspPlacement | undefined =
    previous.length === 1 ? previous[0] : undefined;
  const indexed: Map<number, Map<number, IHumanGraspPlacement>> | undefined =
    previous.length > 1 ? new Map() : undefined;
  if (indexed !== undefined)
    for (const placement of previous) {
      const { turn, tilt }: IHumanGraspPlacement = placement;
      let row: Map<number, IHumanGraspPlacement> | undefined = indexed.get(turn);
      if (row === undefined) {
        row = new Map();
        indexed.set(turn, row);
      }
      if (!row.has(tilt)) row.set(tilt, placement);
    }
  return turns.flatMap((turn: number): IHumanGraspPlacement[] => {
    let goal: ReturnType<typeof at> | undefined;
    const row: Map<number, IHumanGraspPlacement> | undefined = indexed?.get(turn);
    return tilts.map((tilt: number): IHumanGraspPlacement => {
      const known: IHumanGraspPlacement | undefined =
        single?.turn === turn && single.tilt === tilt ? single : row?.get(tilt);
      if (known !== undefined) return known;
      goal ??= at(turn);
      return graspPlacement(turn, tilt, goal(tilt));
    });
  });
}
