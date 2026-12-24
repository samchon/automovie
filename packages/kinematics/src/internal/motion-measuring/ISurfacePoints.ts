import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A surface as balls around points: it is the hull of them, or what the points and lines
 * between them span. With a `disc` each point is the middle of a flat round one.
 */
export interface ISurfacePoints {
  /** Its points in the frame that is asked, metres. */
  readonly points: readonly IAutoMovieVector3[];

  /** Radius around them, metres. */
  readonly radius: number;

  /** The disc around each point, or `null` for none. */
  readonly disc: ISurfacePoints.IDisc | null;

  /** Whether it is one plane with an outline, whose corners are the points in order. */
  readonly flat: boolean;

  /** Unit axis in that frame about which the site states that it rolls, or `null`. */
  readonly rolls: IAutoMovieVector3 | null;
}
export namespace ISurfacePoints {
  /** A flat round disc. */
  export interface IDisc {
    /** Unit axis square to it, in the frame that is asked. */
    readonly axis: IAutoMovieVector3;

    /** Its radius, metres. */
    readonly radius: number;
  }
}
