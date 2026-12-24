import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The edge over which one leaves a car, in the frame of its model. */
export interface ICarrierEdge {
  /** Its middle, `+Y` up and `+Z` out of the car. */
  readonly frame: IAutoMovieRigidTransform;

  /** Its length, metres. */
  readonly width: number;

  /** Clear height over it, metres, or `null` under an open sky. */
  readonly height: number | null;
}
