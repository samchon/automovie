import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix3,
  AutoMovieGeometryRec709Xyz,
} from "@automovie/geometry";
import type { IAutoMovieFilmOptics } from "@automovie/interface";

import { planckianWhite } from "./planckianWhite";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const { apply, multiply, transpose } = AutoMovieGeometryMatrix3;

/**
 * CIE CAT02 cone-response matrix (CIE 159:2004), row-major, from XYZ to the
 * sharpened LMS space the von Kries adaptation scales.
 */
const CAT02: readonly number[] = [
  0.7328, 0.4296, -0.1624, -0.7036, 1.6975, 0.0061, 0.003, 0.0136, 0.9834,
];

/**
 * The D65 working white's chromaticity, (0.3127, 0.3290), as IEC 61966-2-1
 * defines it for the Rec. 709 space.
 */
const D65: readonly [number, number] = [0.3127, 0.329];

/** The working white's cone response at unit luminance. */
const D65_CONES: readonly number[] = apply(CAT02, [
  D65[0] / D65[1],
  1,
  (1 - D65[0] - D65[1]) / D65[1],
]);

/** Linear Rec. 709 to cone responses. */
const RGB_TO_CONES: readonly number[] = multiply(
  CAT02,
  AutoMovieGeometryRec709Xyz.toXyz,
);

/** Cone responses to linear Rec. 709. */
const CONES_TO_RGB: readonly number[] = multiply(
  AutoMovieGeometryRec709Xyz.fromXyz,
  invertCat02(),
);

/**
 * The linear part of a film's camera response, as one row-major 3 × 3 matrix
 * applied to linear Rec. 709 scene values: ISO 12232:2019 saturation-based
 * exposure scale times complete von Kries CAT02 white-balance adaptation.
 */
export function filmResponseMatrix(
  optics: Pick<IAutoMovieFilmOptics, "ev100" | "whiteBalance">,
): number[] {
  const scale: number = 1 / (1.2 * powBinary64(2, optics.ev100));
  if (optics.whiteBalance === undefined)
    return [scale, 0, 0, 0, scale, 0, 0, 0, scale];

  // RGB → cones, scale each cone response between the two whites, cones →
  // RGB, then expose.
  const source: readonly number[] = apply(
    RGB_TO_CONES,
    planckianWhite(optics.whiteBalance),
  );
  const balanced: number[] = RGB_TO_CONES.map(
    (value: number, at: number): number => {
      const cone: number = Math.floor(at / 3);
      return (D65_CONES[cone]! / source[cone]!) * value;
    },
  );
  return multiply(CONES_TO_RGB, balanced).map(
    (value: number): number => value * scale,
  );
}

/** The inverse of {@link CAT02}, whose determinant is positive. */
function invertCat02(): number[] {
  const { determinant, matrix } =
    AutoMovieGeometryMath.cofactorJacobian(CAT02);
  return transpose(matrix).map(
    (value: number): number => value / determinant,
  );
}
