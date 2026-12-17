import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import type { ICrutchStairsFlightClimb } from "./ICrutchStairsFlightClimb";
import type { ICrutchStairsFlightMove } from "./ICrutchStairsFlightMove";

/**
 * How many treads the sound foot stands past for a plant window opening at a
 * second.
 *
 *   The window of a tread opens when the foot is set down there, after its
 *   step's foot stance begins (each step's start going up, its middle going
 *   down).
 *
 * @param climb The climb.
 * @returns The reader of the tread count, 0 for the entry floor, from the
 *   window's opening, seconds since the climb's start.
 */
export function prepareCrutchStairsFlightArrived(
  climb: ICrutchStairsFlightClimb,
): (
  t: number,
) => number {
  const opens: readonly number[] = climb.moves.map(
    (_: ICrutchStairsFlightMove, i: number): number =>
      climb.ready + i * climb.step + (climb.sign > 0 ? 0 : 0.5) * climb.step,
  );
  return AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
    opens.length,
    (index: number): number => opens[index]!,
  );
}
