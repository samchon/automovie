import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingInstantBound } from "./IAutoMovieStagingInstantBound";
import type { IAutoMovieStagingInstantSource } from "./IAutoMovieStagingInstantSource";

/**
 * A named moment.
 *
 * Its second is found together with all others from their bounds, from the
 * distances that lie between them and from the limits of the bodies. Bounds
 * that contradict each other are reported as the ring they form.
 */
export interface IAutoMovieStagingInstant extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "instant";

  /**
   * What fixes it. Absent, only `bounds` and the needs of other statements do.
   */
  readonly at?: IAutoMovieStagingInstantSource;

  /** Its distance to other moments. */
  readonly bounds?: readonly IAutoMovieStagingInstantBound[];
}
