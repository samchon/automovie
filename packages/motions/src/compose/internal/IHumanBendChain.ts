import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePreparedChainPlant,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * An arm chain prepared on a posture's trunk.
 */
export interface IHumanBendChain {
  /*
   * The engine's preparation of the chain.
   */
  prepared: IAutoMoviePreparedChainPlant;

  /*
   * The shoulder joint, world metres.
   */
  shoulder: IAutoMovieVector3;

  /*
   * The arm's length from the shoulder to the wrist, metres.
   */
  span: number;

  /*
   * The rig's clinical axes by bone.
   */
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;

  /*
   * The hand's joint as the chain's pose holds it, the effector's current
   * articulation the fit's distal twist starts from
   * (`AutoMovieEngineMotionChainTwist.split`); null angles where the pose
   * leaves it at rest.
   */
  hand: IAutoMovieJointPose;

  /*
   * Every collider segment of the chain's pose placed, in profile order,
   * the arm's own at the pose's joints: the placement the tangle audit
   * reads, placed once on first use.
   */
  profile(): readonly IAutoMovieMotionHumanColliders.IPlaced[];
}
