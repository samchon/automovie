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
}
