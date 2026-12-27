import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { NESTED_COORDINATE_OPERATIONS } from "../../scalar-arithmetic/NESTED_COORDINATE_OPERATIONS";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import { norm } from "./norm";

/**
 * Prepare Cramer's rule for several right-hand sides. Null when the determinant is no
 * greater than its own rounding.
 *
 * Each term multiplies three nested coordinates by two products and passes a
 * difference and two sums.
 */
export function prepareSolve3(
  c0: Readonly<AutoMovieVector3Tuple>,
  c1: Readonly<AutoMovieVector3Tuple>,
  c2: Readonly<AutoMovieVector3Tuple>,
): ((b: Readonly<AutoMovieVector3Tuple>) => AutoMovieVector3Tuple) | null {
  const c0x: number = c0[0];
  const c0y: number = c0[1];
  const c0z: number = c0[2];
  const c1x: number = c1[0];
  const c1y: number = c1[1];
  const c1z: number = c1[2];
  const c2x: number = c2[0];
  const c2y: number = c2[1];
  const c2z: number = c2[2];

  const m0x: number = c1y * c2z - c1z * c2y;
  const m0y: number = c1z * c2x - c1x * c2z;
  const m0z: number = c1x * c2y - c1y * c2x;
  const det: number = c0x * m0x + c0y * m0y + c0z * m0z;

  const n0Sq: number = c0x * c0x + c0y * c0y + c0z * c0z;
  const n1Sq: number = c1x * c1x + c1y * c1y + c1z * c1z;
  const n2Sq: number = c2x * c2x + c2y * c2y + c2z * c2z;
  const prodSq: number = n0Sq * n1Sq * n2Sq;
  const size: number =
    prodSq > 1e-280 && prodSq < 1e280
      ? Math.sqrt(prodSq)
      : norm(c0) * norm(c1) * norm(c2);
  if (
    (det < 0 ? -det : det) <=
    roundingBound(3 * NESTED_COORDINATE_OPERATIONS + 7, size)
  )
    return null;

  return (b: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => {
    const bx: number = b[0];
    const by: number = b[1];
    const bz: number = b[2];
    return [
      (bx * m0x + by * m0y + bz * m0z) / det,
      (c0x * (by * c2z - bz * c2y) +
        c0y * (bz * c2x - bx * c2z) +
        c0z * (bx * c2y - by * c2x)) /
        det,
      (c0x * (c1y * bz - c1z * by) +
        c0y * (c1z * bx - c1x * bz) +
        c0z * (c1x * by - c1y * bx)) /
        det,
    ];
  };
}
