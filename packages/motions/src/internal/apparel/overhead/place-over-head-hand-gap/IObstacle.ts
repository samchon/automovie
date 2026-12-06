import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * One shape of the partner's upper body as a grip shape meets it: whether its
 * piece is the neck, its parent pose and the prepared distance.
 */
export interface IObstacle {
  neck: boolean;
  pose: IAutoMovieRigidTransform;
  distance: (
    poseA: IAutoMovieRigidTransform,
    poseB: IAutoMovieRigidTransform,
  ) => number;
}
