import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";

/**
 * A loose part that comes apart along a cut.
 *
 * What lies on both sides moves on its own from then on, and mass and speed stay as
 * they were. A cut that never meets the part is reported.
 */
export interface IAutoMovieStagingChangeCut extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "cut";

  /** When it is made. */
  readonly during: IAutoMovieStagingInterval;

  /** The body. */
  readonly body: string;

  /** Id of its loose part. */
  readonly loose: string;

  /** Where it runs. */
  readonly along: IAutoMovieStagingChangeCut.ILine | IAutoMovieStagingChangeCut.IEdge;
}
export namespace IAutoMovieStagingChangeCut {
  /** A line through the part as it is at rest, passed at an even speed. */
  export interface ILine {
    /** The variant. */
    readonly type: "line";

    /**
     * Places in the frame in which the rest places of the part are stated, metres.
     *
     * @minItems 2
     */
    readonly places: readonly IAutoMovieVector3[];
  }

  /** Wherever a straight edge passes through it, in every layer of it. */
  export interface IEdge {
    /** The variant. */
    readonly type: "edge";

    /** One end of the edge. */
    readonly from: IAutoMovieFrameReference;

    /** The other end. */
    readonly to: IAutoMovieFrameReference;
  }
}
