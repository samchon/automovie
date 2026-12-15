import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidJoin,
} from "@automovie/interface";

/**
 * Construction-scoped transient caches shared across clamp retries and band
 * preparation, cleared before returning any public join handle.
 */
export interface ISolidJoinComposeScope {
  active: boolean;
  readonly curvePoints: Map<number, IAutoMovieSolidIntersection.IPoint | null>;
  readonly columns: Map<
    number,
    IAutoMovieResult<
      IAutoMovieSolidJoin.IColumn | null,
      IAutoMovieGeometryError,
      null
    >
  >;
}
