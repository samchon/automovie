import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A partner's collider with the audit's bone samples in segment coordinates. */
export interface IHumanArmObstacle extends IAutoMovieMotionHumanColliders.IPlaced {
  boneProbes?: readonly IAutoMovieVector3[];
  /** Arm bones that must clear this part without skin compression on a refined station. */
  uncompressed?: readonly AutoMovieHumanoidBone[];
}
