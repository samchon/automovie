import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A solid's lowest point at its carrier's world frame.
 */
export type Lowest = (
  world: IAutoMovieRigidTransform,
) => IAutoMovieVector3 | null;
