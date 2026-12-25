import type {
  IAutoMovieSubdivisionRing,
  IAutoMovieSubdivisionRingEigenbasis,
} from "@automovie/interface";

import { prepareSubdivisionRingEigenbasis } from "./prepareSubdivisionRingEigenbasis";

/**
 * Estimate the limit point and tangent span of an admitted stationary quad
 * ring.
 *
 * Use sharpness 0 or 10 so the subdivision rule stays fixed. Affine iteration
 * gives the limit point, and two iterated zero-sum masks yield tangent
 * vectors. The vectors span the tangent plane without a prescribed
 * orientation or magnitude.
 */
export function subdivisionRingEigenbasis(
  ring: IAutoMovieSubdivisionRing,
): IAutoMovieSubdivisionRingEigenbasis.IResult {
  return prepareSubdivisionRingEigenbasis(
    ring.sharpness,
    ring.diagonals.length / 3,
  )(ring);
}
