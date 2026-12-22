import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Everything below the plane y = 0 of its frame, such as a floor. */
export interface ISeparationHalfSpace {
  readonly kind: "half-space";
  /** Placement in the frame of the bone or prop that carries it. */
  readonly transform: IAutoMovieRigidTransform;
}
