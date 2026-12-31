import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieFrameReference } from "../../staging";
import type { IAutoMovieShotZone } from "./IAutoMovieShotZone";

/** Points framed together, of one body or of several. */
export interface IAutoMovieShotRegion extends IAutoMovieCompilerNode {
  /** The points, each the origin of a frame. One without a place at an instant is left out there. */
  readonly frames: readonly [
    IAutoMovieFrameReference,
    ...IAutoMovieFrameReference[],
  ];

  /** Null skips the outer containment verdict. */
  readonly hard: IAutoMovieShotZone | null;

  /** Null skips the inner verdict. Neither zone changes placement. */
  readonly dead: IAutoMovieShotZone | null;

  /**
   * Optional environment anchor or region paths framed alongside {@link frames}
   * under the same {@link hard} and {@link dead} zones. Absent frames staged
   * body references alone.
   */
  readonly environment?: readonly IAutoMovieShotRegion.IEnvironmentTarget[];
}

export namespace IAutoMovieShotRegion {
  /** One environment anchor or region path included in a shot region. */
  export interface IEnvironmentTarget {
    /** Path segments addressing the anchor or region in the shot's environment. */
    readonly path: readonly [string, ...string[]];
  }
}
