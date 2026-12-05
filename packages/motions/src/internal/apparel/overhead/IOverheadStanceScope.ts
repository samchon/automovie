
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IOverheadPath } from "./IOverheadPath";

/**
 * What a neck-loop plan chooses its stance from.
 */
export interface IOverheadStanceScope {
  /**
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlaceOverHead>;

  /**
   * The action's parameters.
   */
  p: IAutoMovieMotionHumanPlaceOverHead;

  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The hand that holds the loop at entry.
   */
  side: AutoMovieHumanSide;

  /**
   * The hand that takes the loop's other handle.
   */
  other: AutoMovieHumanSide;

  /**
   * The entry posture.
   */
  entry: IAutoMovieMotionHumanPosture;

  /**
   * The entry pose's bones.
   */
  pose: IAutoMovieResolvedBones;

  /**
   * The shoulder joints a stance is read at.
   */
  shoulders: readonly AutoMovieHumanoidBone[];

  /**
   * The arm's reach, metres.
   */
  reach: number;

  /**
   * The loop's path.
   */
  path: IOverheadPath;

  /**
   * The holding hand's target for a loop frame.
   * Parameter frame: The loop's frame.
   * Returns: The target.
   */
  holding: (
    frame: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;

  /**
   * The other hand's target for a loop frame.
   * Parameter frame: The loop's frame.
   * Returns: The target.
   */
  grasping: (
    frame: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;
}
