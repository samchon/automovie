import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/** Complete 55-bone humanoid skeleton derived from rest frames. */
export interface IHumanDerivedSkinRig {
  /** The left limb and eye frames were independently measured. */
  bilateral?: true;

  /** Canonical 55-bone skeleton in parent-before-child order, metres. */
  skeleton: IAutoMovieSkeleton;

  /** Clinical joint axes keyed by humanoid bone (matching `skeleton.bones`). */
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;

  /** Clinical rest frames keyed by humanoid bone (empty when rest is neutral). */
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;

  /** Rest world positions of the 55 bones in body metres. */
  jointPositions: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple>;
}
