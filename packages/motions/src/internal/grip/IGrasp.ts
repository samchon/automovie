import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropHold,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A grasp resolved for `on`: the arm's goal for the closure, the grip socket's
 * frame there (world), the prop's frame there (world), the open preshape and
 * the closed fingers a hold keeps.
 */
export interface IGrasp {
  side: AutoMovieHumanSide;
  kind: AutoMovieGripKind;
  axialRoll?: boolean;
  opposedPads?: true;
  fixedWrist?: true;
  aperture?: number;
  goal: IAutoMovieMotionHumanEffectorGoal;
  hand: IAutoMovieQuaternion | undefined;
  socket: IAutoMovieRigidTransform | undefined;
  prop: IAutoMovieRigidTransform | undefined;
  open: IAutoMovieMotionHumanPosture["joints"];
  fingers: IAutoMovieMotionPropHold["fingers"];
  /**
   * The grasped part's colliders in the world at the closure, which the
   * preshape keeps the digits clear of; none for a body site.
   */
  colliders?: readonly IAutoMovieCurlChainUntilContact.ICollider[];
  /** The defaults the grasp read (the approach's setback). */
  defaults?: readonly IAutoMovieMotionHumanDefault.IUse[];
  /** The skill readings the grasp made (the preshape's aperture margin). */
  variations?: readonly IAutoMovieMotionHumanVariation.IUse[];
}
