import type { AutoMovieVector3Tuple } from "../geometry/primitive/AutoMovieVector3Tuple";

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
  position: Readonly<AutoMovieVector3Tuple>;

  /**
   * End of a leaf bone's drawn segment in the same frame, metres;
   * null when child joints terminate its drawn segments.
   */
  tip: Readonly<AutoMovieVector3Tuple> | null;

  /** Skin girth radius of the segment leaving the joint, metres. */
  radius: number;

  /**
   * What calipers read at the pelvis, the natural waist, the chest or the vault of the
   * head. The head keeps the girth of its `radius` and takes from it the share of its
   * breadth in its length.
   */
  section?: IAutoMovieFigureBone.ISection;

  /** Radius at the hand's wrist joint in metres. */
  wristRadius?: number;

  /** A point on the longitudinal heel plane of a foot joint, in bind metres. */
  heel?: Readonly<AutoMovieVector3Tuple>;

  /**
   * A foot joint's heel middle: the middle of the heel's breadth on its rear
   * plane, in bind metres. Given with `heel`.
   */
  heelMiddle?: Readonly<AutoMovieVector3Tuple>;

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
  ballMiddle?: Readonly<AutoMovieVector3Tuple>;

  /**
   * A foot joint's breadth across the metatarsal heads (ANSUR II foot
   * breadth), metres, about {@link ballMiddle}. Given with `heel`.
   *
   * @exclusiveMinimum 0
   */
  ballBreadth?: number;
}

/** Named shapes of `IAutoMovieFigureBone`. */
export namespace IAutoMovieFigureBone {
  /** Horizontal calipers of a segment that stands upright at rest. */
  export interface ISection {
    /** Full measure from side to side, metres. */
    readonly breadth: number;

    /** Full measure from front to back, metres. */
    readonly depth: number;

    /**
     * Height above the floor at which it was read, metres. Omitted, it is that of the
     * joint.
     */
    readonly height?: number;
  }
}
