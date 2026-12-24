import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelWish } from "./ILevelWish";

/**
 * Measure how far a place in level axes stays from a wish.
 *
 * @returns The distance in metres, and whether the height has a part in it.
 */
export function missLevelWish(
  { height, lines }: Pick<ILevelWish, "height" | "lines">,
  place: Vector,
  tolerance: number,
): { readonly missed: number; readonly rises: boolean } {
  const rise: number = height === null ? 0 : height - place.y;
  const left: readonly number[] = lines.map(
    (line) => line.value - V.dot(line, place),
  );
  return {
    missed: Math.sqrt(left.reduce((sum, one) => sum + one * one, rise * rise)),
    rises: Math.abs(rise) > tolerance || lines.some(({ y }, index) => y !== 0 && Math.abs(left[index]!) > tolerance),
  };
}
