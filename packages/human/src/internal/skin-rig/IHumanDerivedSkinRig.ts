import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkinRollHelper,
} from "@automovie/interface";

import type { IHumanSkinBoneSegment } from "./IHumanSkinBoneSegment";

/** Complete 55-bone humanoid skeleton and 6 twist helpers derived from rest frames. */
export interface IHumanDerivedSkinRig {
  /** Canonical 55-bone skeleton in parent-before-child order, metres. */
  skeleton: IAutoMovieSkeleton;

  /** Six VRM 1.0 roll-constrained limb twist helper joints. */
  rollHelpers: IAutoMovieSkinRollHelper[];

  /** Clinical joint axes keyed by humanoid bone (matching `skeleton.bones`). */
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;

  /** Clinical rest frames keyed by humanoid bone (empty when rest is neutral). */
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;

  /** Rest world positions of all 61 skin joints in body metres. */
  jointPositions: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple>;

  /** Anatomical bone segments (head, tail, nominal radius) for all 61 skin joints. */
  segments: readonly IHumanSkinBoneSegment[];
}
