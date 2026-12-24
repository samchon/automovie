import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A surface given by points: each part is the hull of its points, with a flat disc and
 * then a ball around each of them. A bent line gives one part for each of its stretches, and an
 * outline with a hollow gives its convex cuts.
 */
export interface ISurfaceGapPoints {
  /** The variant. */
  readonly kind: "points";

  /** The points of each part, metres, one at least. */
  readonly parts: readonly (readonly IAutoMovieVector3[])[];

  /** Radius of the ball around them, metres, 0 for none. */
  readonly radius: number;

  /** The disc around them, or `null` for none. */
  readonly disc: ISurfaceGapPoints.IDisc | null;
}
export namespace ISurfaceGapPoints {
  /** A flat round disc. */
  export interface IDisc {
    /** Unit axis square to it. */
    readonly axis: IAutoMovieVector3;

    /** Metres, above 0. */
    readonly radius: number;
  }
}
