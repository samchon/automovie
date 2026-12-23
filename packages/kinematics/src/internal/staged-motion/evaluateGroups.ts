import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { ITimeGroup } from "./ITimeGroup";
import { locatePiece } from "./locatePiece";

/**
 * Write the value of every component at a second and, when asked, its rate.
 *
 * Outside its times a curve has the value of its nearest end and the rate 0. A side
 * counts there too: the end is inside from the left and the begin from the right.
 */
export function evaluateGroups(
  groups: readonly ITimeGroup[],
  second: number,
  side: AutoMovieCompilerSide,
  values: Float64Array,
  rates: Float64Array | null,
): void {
  for (const { times, width, coefficients, slots } of groups) {
    const pieces: number = times.length - 1;
    const piece: number = locatePiece(times, pieces, second, side);
    const start: number = times[0]!;
    const end: number = times[pieces]!;
    const inside: boolean = side === "right" ? second >= start && second < end : second > start && second <= end;
    const u: number = (inside ? second : second <= start ? start : end) - times[piece]!;
    for (let component: number = 0; component < width; ++component) {
      const first: number = 4 * (width * piece + component);
      const k1: number = coefficients[first + 1]!;
      const k2: number = coefficients[first + 2]!;
      const k3: number = coefficients[first + 3]!;
      values[slots[component]!] = ((k3 * u + k2) * u + k1) * u + coefficients[first]!;
      if (rates) rates[slots[component]!] = inside ? (3 * k3 * u + 2 * k2) * u + k1 : 0;
    }
  }
}
