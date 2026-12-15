import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A partner's collider with the audit's bone samples in segment coordinates. */
export interface IHumanArmObstacle extends IAutoMovieMotionHumanColliders.IPlaced {
  boneProbes?: readonly IAutoMovieVector3[];
}
