import type { IAutoMovieFluidDomain } from "../../../fluid/IAutoMovieFluidDomain";

/** A shallow body of water advancing from its initial state with its spray. */
export interface IAutoMovieMotionMovementFluid {
  /** The simulated water. */
  readonly type: "fluid";

  /** The world lattice, its solver limits and its emitters. */
  readonly domain: IAutoMovieFluidDomain;

  /** The film second of the initial state. */
  readonly start: number;
}
