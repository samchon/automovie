import type { IAutoMovieFrameBody } from "../term/IAutoMovieFrameBody";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieSurfacePlace } from "../term/IAutoMovieSurfacePlace";
import type { IAutoMovieStagingAttitude } from "./IAutoMovieStagingAttitude";

/** A frame over the surface of a site, through places on that surface. */
export interface IAutoMovieStagingCourseSurface {
  /** The variant. */
  readonly type: "surface";

  /** The frame that moves. */
  readonly frame: IAutoMovieFrameReference;

  /** The site whose surface carries the way. */
  readonly on: IAutoMovieFrameBody;

  /**
   * The places in order. Between them the way is the shortest one on the
   * surface with rounded joins.
   *
   * @minItems 1
   */
  readonly places: readonly IAutoMovieStagingCourseSurface.IPoint[];

  /** The attitude on the way. */
  readonly attitude: IAutoMovieStagingAttitude;
}
export namespace IAutoMovieStagingCourseSurface {
  /** One place on the way. */
  export interface IPoint {
    /** Where on the surface. */
    readonly place: IAutoMovieSurfacePlace;

    /** When it is passed. Only read by a keyed pace. */
    readonly at?: IAutoMovieInstantReference;
  }
}
