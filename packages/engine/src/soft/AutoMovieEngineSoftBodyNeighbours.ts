import { SOFT_BODY_NEIGHBOURS } from "../internal/soft-body-lattice/SOFT_BODY_NEIGHBOURS";

/**
 * Twelve ordered structural, shear and bending offsets. Both solvers and the
 * correction gather share this internal table without mutating it; mirror-pair
 * folding depends on this exact ordering.
 */
export const AutoMovieEngineSoftBodyNeighbours: ReadonlyArray<
  readonly [column: number, row: number, family: 0 | 1 | 2]
> = SOFT_BODY_NEIGHBOURS;
