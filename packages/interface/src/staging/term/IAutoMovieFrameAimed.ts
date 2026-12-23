import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";

/** A frame turned so that one of its axes points at a target. */
export interface IAutoMovieFrameAimed {
  /** The variant. */
  readonly type: "aimed";

  /** Gives the origin, and the attitude from which the least turn is taken. */
  readonly from: IAutoMovieFrameReference;

  /** Unit axis of `from` that is turned. */
  readonly axis: IAutoMovieVector3;

  /** Frame whose origin the axis meets. */
  readonly toward: IAutoMovieFrameReference;

  /**
   * An axis of `from` and the direction in the world that it stays nearest to,
   * which decides the turn about `axis`. Absent, the turn is the least one.
   */
  readonly upright?: IAutoMovieFrameAimed.IUpright;
}
export namespace IAutoMovieFrameAimed {
  /** What settles the turn about the aimed axis. */
  export interface IUpright {
    /** Unit axis of the frame. */
    readonly axis: IAutoMovieVector3;

    /** Unit direction in world axes. */
    readonly toward: IAutoMovieVector3;
  }
}
