import { scaled } from "../authored-measures/scaled";
import type { ICellDress } from "./ICellDress";
import { outline } from "./outline";

/**
 * A body along one axis of the cell whose sections keep an even distance from its sides.
 *
 * @param rows Stations with how far in the sides lie and how round the corners are, both in
 *   shares of the shortest side. An inset may differ for the two axes of the section.
 */
export function slab(
  axis: ICellDress.Axis,
  rows: readonly (readonly [
    station: ICellDress.Place,
    inset: number | readonly [number, number],
    radius?: number,
  ])[],
  openings?: ICellDress.ILofted["openings"],
): ICellDress.ILofted {
  return {
    axis,
    sections: rows.map(([station, inset, radius]) => {
      const [a, b] = typeof inset === "number" ? [inset, inset] : inset;
      return {
        station,
        outline: outline(
          [
            [-0.5, a],
            [0.5, scaled<never>(-1, a)],
          ],
          [
            [-0.5, b],
            [0.5, scaled<never>(-1, b)],
          ],
          radius,
        ),
      };
    }),
    ...(openings === undefined ? {} : { openings }),
  };
}
