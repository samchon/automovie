import type { IAutoMovieSoftBodyDomain } from "../soft";

/** Supplied particles in the lattice's row-major order. */
export interface IAutoMovieMotionLattice extends IAutoMovieSoftBodyDomain {
  readonly type: "lattice";
}
