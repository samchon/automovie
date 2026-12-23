import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A place of one hand, stated for the hand that acts and mirrored for the other.
 *
 * Directions and distances are on the performer's heading: `x` and `out` point
 * to the acting hand's own side, `y` up and `z` ahead.
 */
export interface IHandPlace {
  /**
   * What the distances are measured from: a body region or the origin of a frame,
   * such as a hat's brim; the chest when absent. A `side` region is the acting
   * hand's own, such as `cheek` for `cheekLeft`. `reach` is a place of the wrist,
   * where the arm ends that is stretched out of its shoulder, whatever surface
   * of the hand is shown. Two ends of one stroke both state it, or neither does.
   */
  readonly from?:
    | { readonly reach: IHandPlace.IReach }
    | { readonly frame: IAutoMovieMotionFrameTarget }
    | { readonly region: AutoMovieHumanoidRegion }
    | { readonly side: "cheek" | "temple" | "ear" | "neck" | "shoulder" | "chest" | "hip" | "pocketFront" };

  /** Shoulder half-widths out to the acting hand's side; negative across the body. */
  readonly out?: number;

  /** Metres added to `out`, for a size shown true to scale. */
  readonly outMetres?: number;

  /** Forearm lengths up; negative below. */
  readonly up?: number;

  /** Metres added to `up`, for a height shown true to scale. */
  readonly upMetres?: number;

  /** Forearm lengths ahead. */
  readonly ahead?: number;

  /** The direction the fingers point, which is kept exactly. */
  readonly fingers: IAutoMovieVector3;

  /** The direction the palm faces, as near as the fingers allow. */
  readonly palm: IAutoMovieVector3;
}

/** The parts of an {@link IHandPlace}. */
export namespace IHandPlace {
  /** A line out of the acting shoulder and how far the arm goes along it. */
  export interface IReach {
    /** Degrees from straight ahead out to the acting hand's side; negative across the body. */
    readonly out: number;

    /** Degrees above level; negative below. */
    readonly up: number;

    /**
     * The distance from the shoulder to the wrist, a share of the arm's length: 1 is a
     * straight elbow.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly stretch: number;
  }
}
