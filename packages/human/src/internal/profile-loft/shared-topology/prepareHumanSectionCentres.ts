import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { mixPoint } from "./mixPoint";
import { sketchRingCenter } from "./sketchRingCenter";

/**
 * Centre a closed section on a capped drawing. All rays in one fit
 * share the centres of the two actual rows. Interpolating those two
 * sums gives the same centre at any fractional station between them.
 */
export function prepareHumanSectionCentres(
  sketch: IHumanSkinSketch, right: boolean,
): (row: number) => AutoMovieVector3Tuple {
  const last: number = sketch.rows.length - 1;
  const centres: (AutoMovieVector3Tuple | undefined)[] = new Array(last + 1);
  const at = (row: number): AutoMovieVector3Tuple => {
    centres[row] ??= sketchRingCenter(sketch, row, right);
    return centres[row];
  };
  return (row: number): AutoMovieVector3Tuple => {
    if (row <= 0) return at(0);
    if (row >= last) return at(last);
    const lower: number = Math.floor(row);
    return lower === row ? at(lower) : mixPoint(at(lower), at(lower + 1), row - lower);
  };
}
