import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "./IStandingBodies";

/**
 * A round rod from its origin along `+Y` that ends in half an ellipsoid.
 *
 * @param length Of the straight part, metres; a plain zero leaves the dome alone.
 * @param radius Metres.
 * @param dome Height of the dome; the radius when absent.
 */
export function domedRod(
  length: IStandingBodies.Measure,
  radius: IStandingBodies.Measure,
  dome: IStandingBodies.Measure = radius,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> {
  return {
    type: "tube",
    stations: [
      { y: 0, outer: radius },
      ...(length === 0 ? [] : [{ y: length, outer: radius }]),
      ...RINGS.map(([height, share]) => ({
        y: MEASURE.plus(length, MEASURE.times(height, dome)),
        outer: MEASURE.times(share, radius),
      })),
    ],
  };
}

/** Height and radius of the rings of a half circle, blunt at the end. */
const RINGS: readonly (readonly [height: number, radius: number])[] = [
  [0.5, 0.866],
  [0.8, 0.6],
  [1, 0.2],
];
