import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";
import type { IAutoMovieScatter } from "./IAutoMovieScatter";
import type { IAutoMovieStagingRotation } from "./IAutoMovieStagingRotation";
import type { IAutoMovieStagingVector3 } from "./IAutoMovieStagingVector3";

/** A frame placed in another one by a fixed transform. */
export interface IAutoMovieFrameOffset {
  /** The variant. */
  readonly type: "offset";

  /** The frame it is placed in. */
  readonly from: IAutoMovieFrameReference;

  /** This frame in `from`. */
  readonly by: IAutoMovieFrameOffset.ITransform;

  /**
   * A further shift along the axes of `from`, metres, for lengths that depend on
   * a body. Absent, none.
   */
  readonly shift?: IAutoMovieFrameOffset.IShift;

  /** A drawn deviation from `by`. Absent, none. */
  readonly scatter?: IAutoMovieScatter;
}
export namespace IAutoMovieFrameOffset {
  /** A placement with its axes expressed in the enclosing frame. */
  export interface ITransform extends IAutoMovieRigidTransform {
    /** Attitude read before the optional scatter. */
    rotation: IAutoMovieStagingRotation;
  }

  /** A shift by axis. An absent one is 0. */
  export interface IShift {
    /** Along `+X`. */
    readonly x?: IAutoMovieStagingNumber;

    /** Along `+Y`. */
    readonly y?: IAutoMovieStagingNumber;

    /** Along `+Z`. */
    readonly z?: IAutoMovieStagingNumber;

    /** A further displacement along a direction. Absent, only the axes count. */
    readonly along?: IAutoMovieFrameOffset.IAlong;
  }

  /** A distance along a direction in the same axes as the shift. */
  export interface IAlong {
    /** Only the direction counts. A zero vector adds no displacement. */
    readonly direction: IAutoMovieStagingVector3;

    /** Metres along the direction. A negative value moves the other way. */
    readonly distance: IAutoMovieStagingNumber;
  }
}
