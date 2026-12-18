import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A bar's length and its frame: midway, with `+Y` from the first end on. */
export interface IModelBar {
  /** Distance between the ends, metres. */
  readonly length: number;

  /** The bar's frame in the space its ends are given in. */
  readonly frame: IAutoMovieRigidTransform;
}
