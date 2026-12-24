import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { ITimeGroup } from "./ITimeGroup";

/**
 * Write the value of every component at a second and, when asked, its rate.
 *
 * Outside its times a curve has the value of its nearest end and the rate 0. A side
 * counts there too: the end is inside from the left and the begin from the right. A
 * later pass has the pieces of the first one and what was gained since.
 */
export function evaluateGroups(
  groups: readonly ITimeGroup[],
  second: number,
  side: AutoMovieCompilerSide,
  values: Float64Array,
  rates: Float64Array | null,
): void {
  for (const { times, passes, width, coefficients, rises, slots } of groups) {
    const { piece, pass, seconds, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
      times,
      second,
      side,
      passes,
    );
    for (let component: number = 0; component < width; ++component) {
      const first: number = 4 * (width * piece + component);
      const slot: number = slots[component]!;
      values[slot] =
        AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, first, seconds) + pass * rises[component]!;
      if (rates)
        rates[slot] =
          outside ? 0 : AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, first, seconds);
    }
  }
}
