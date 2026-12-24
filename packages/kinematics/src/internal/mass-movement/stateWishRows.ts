import type { ILevelWish } from "./ILevelWish";
import type { IMassWishRow } from "./IMassWishRow";

/**
 * Part of the tolerance of a place within which a line that leans is met. Its level part may be
 * small, and the rounding of the height would then send the mass far to one side.
 */
const PART: number = 1 / 8;

/**
 * State the lines of a wish over the level places of a mass whose height is known.
 *
 * @param knot Unknown x of the mass at the second of the wish. Its z is two further on.
 * @param height Of the mass at that second, metres.
 * @param unit Size of a place, metres.
 */
export function stateWishRows(
  { lines, rank, weight }: ILevelWish,
  knot: number,
  height: number,
  unit: number,
  tolerance: number,
): readonly IMassWishRow[] {
  return lines.map(({ x, y, z, value }) => ({
    on: ([[knot, x], [knot + 2, z]] as const).filter(
      ([, factor]) => factor !== 0,
    ),
    value: value - y * height,
    slack: y === 0 ? 0 : PART * tolerance,
    unit,
    rank,
    weight,
  }));
}
