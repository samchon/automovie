import { AutoMovieGeometryRec709Xyz } from "@automovie/geometry";

import { PLANCKIAN_RANGE } from "./PLANCKIAN_RANGE";

/**
 * The colour of a black body at `temperature` kelvin, as linear Rec. 709 RGB with
 * luminance Y = 1, using the cubic approximation of the Planckian locus by Kim
 * et al. (2002) over 1667 K to 25000 K.
 */
export function planckianWhite(temperature: number): [number, number, number] {
  const kelvin: number = Math.min(
    PLANCKIAN_RANGE[1],
    Math.max(PLANCKIAN_RANGE[0], temperature),
  );

  // x from 1/T, in two pieces split at 4000 K.
  const t1: number = 1e3 / kelvin;
  const t2: number = t1 * t1;
  const t3: number = t2 * t1;
  const x: number =
    kelvin <= 4000
      ? -0.2661239 * t3 - 0.2343589 * t2 + 0.8776956 * t1 + 0.17991
      : -3.0258469 * t3 + 2.1070379 * t2 + 0.2226347 * t1 + 0.24039;

  // y from x, in three pieces split at 2222 K and 4000 K.
  const x2: number = x * x;
  const x3: number = x2 * x;
  const y: number =
    kelvin <= 2222
      ? -1.1063814 * x3 - 1.3481102 * x2 + 2.18555832 * x - 0.20219683
      : kelvin <= 4000
        ? -0.9549476 * x3 - 1.37418593 * x2 + 2.09137015 * x - 0.16748867
        : 3.081758 * x3 - 5.8733867 * x2 + 3.75112997 * x - 0.37001483;

  // XYZ at unit luminance, then linear Rec. 709.
  const xyz: [number, number, number] = [x / y, 1, (1 - x - y) / y];
  return [
    AutoMovieGeometryRec709Xyz.fromXyz[0]! * xyz[0] +
      AutoMovieGeometryRec709Xyz.fromXyz[1]! * xyz[1] +
      AutoMovieGeometryRec709Xyz.fromXyz[2]! * xyz[2],
    AutoMovieGeometryRec709Xyz.fromXyz[3]! * xyz[0] +
      AutoMovieGeometryRec709Xyz.fromXyz[4]! * xyz[1] +
      AutoMovieGeometryRec709Xyz.fromXyz[5]! * xyz[2],
    AutoMovieGeometryRec709Xyz.fromXyz[6]! * xyz[0] +
      AutoMovieGeometryRec709Xyz.fromXyz[7]! * xyz[1] +
      AutoMovieGeometryRec709Xyz.fromXyz[8]! * xyz[2],
  ];
}
