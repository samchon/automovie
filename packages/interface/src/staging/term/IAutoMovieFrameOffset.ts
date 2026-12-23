import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";
import type { IAutoMovieScatter } from "./IAutoMovieScatter";

/** A frame placed in another one by a fixed transform. */
export interface IAutoMovieFrameOffset {
  /** The variant. */
  readonly type: "offset";

  /** The frame it is placed in. */
  readonly from: IAutoMovieFrameReference;

  /** This frame in `from`. */
  readonly by: IAutoMovieRigidTransform;

  /**
   * A further shift along the axes of `from`, metres, for lengths that depend on
   * a body. Absent, none.
   */
  readonly shift?: IAutoMovieFrameOffset.IShift;

  /** A drawn deviation from `by`. Absent, none. */
  readonly scatter?: IAutoMovieScatter;
}
export namespace IAutoMovieFrameOffset {
  /** A shift by axis. An absent one is 0. */
  export interface IShift {
    /** Along `+X`. */
    readonly x?: IAutoMovieStagingNumber;

    /** Along `+Y`. */
    readonly y?: IAutoMovieStagingNumber;

    /** Along `+Z`. */
    readonly z?: IAutoMovieStagingNumber;
  }
}
