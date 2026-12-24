import type { AutoMovieVector3Tuple } from "../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieResolveHumanoidRingModules } from "../pose/IAutoMovieResolveHumanoidRingModules";

/**
 * One bone at rest of a figure that is drawn from rigid parts.
 *
 * What only a foot has is absent on every other bone.
 */
export interface IAutoMovieFigureBone {
  /** Bone id. */
  bone: string;

  /** Parent bone, or null for the root. */
  parent: string | null;

  /**
   * Joint centre at the achieved bind, metres, with +X to the
   * anatomical left, +Y up and +Z ahead.
   */
  position: AutoMovieVector3Tuple;

  /**
   * End of a leaf bone's drawn segment in the same frame, metres;
   * null when child joints terminate its drawn segments.
   */
  tip: AutoMovieVector3Tuple | null;

  /** Skin girth radius of the segment leaving the joint, metres. */
  radius: number;

  /** Horizontal trunk section shared by the polygon and its collision hulls. */
  section?: IAutoMovieResolveHumanoidRingModules.ISection;
  /** Radius at the hand's wrist joint in metres. */
  wristRadius?: number;

  /** A point on the longitudinal heel plane of a foot joint, in bind metres. */
  heel?: AutoMovieVector3Tuple;

  /**
   * A foot joint's heel middle: the middle of the heel's breadth on its rear
   * plane, in bind metres. Given with `heel`.
   */
  heelMiddle?: AutoMovieVector3Tuple;

  /**
   * A foot joint's heel breadth, metres: the heel's greatest breadth behind
   * the malleoli (ANSUR 1988), about {@link heelMiddle}. Given with `heel`.
   *
   * @exclusiveMinimum 0
   */
  heelBreadth?: number;

  /**
   * A foot joint's ball middle: the middle of its breadth across the
   * metatarsal heads, in bind metres. Given with `heel`.
   */
  ballMiddle?: AutoMovieVector3Tuple;

  /**
   * A foot joint's breadth across the metatarsal heads (ANSUR II foot
   * breadth), metres, about {@link ballMiddle}. Given with `heel`.
   *
   * @exclusiveMinimum 0
   */
  ballBreadth?: number;
}
