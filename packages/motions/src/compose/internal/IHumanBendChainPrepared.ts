import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

/*
 * One trunk both arm chains are prepared on in one synchronous bilateral
 * preparation: the trunk pose, the workspace its forward kinematics runs in
 * and the pose's colliders placed by the first side that reads them.
 */
export interface IHumanBendChainPrepared {
  /*
   * The trunk pose: the posture's root, heading and joints.
   */
  readonly pose: IAutoMoviePose;

  /*
   * The forward-kinematics workspace, dropped once both sides are prepared.
   */
  resolution: IAutoMoviePoseResolution.Getter | undefined;

  /*
   * The sides prepared so far.
   */
  readonly sides: Set<AutoMovieHumanSide>;

  /*
   * The pose's collider segments placed in profile order, from the first
   * side that reads them; both sides read the same placement, which none
   * of them changes.
   */
  profile?: readonly IAutoMovieMotionHumanColliders.IPlaced[];
}
