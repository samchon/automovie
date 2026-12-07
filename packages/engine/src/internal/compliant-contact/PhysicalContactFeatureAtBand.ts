import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * One side's frozen patch along a normal; the given witnesses when the patch is
 * empty.
 */
export type PhysicalContactFeatureAtBand = (
  pose: IAutoMovieRigidTransform,
  direction: IAutoMovieVector3,
  band: number,
) => IAutoMovieVector3[];
