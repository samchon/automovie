import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSource,
  IAutoMovieGeometryError,
  IAutoMovieLoftContract,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * A borrowed, untrimmed generating chart. Its caller keeps the source and
 * prepared loft immutable until releasing the reader. A section or point is
 * in figure mm, independent of the local clinical frame and mesh sampling.
 */
export interface IHumanAnatomicalChart {
  /** Exact leaf identity in this publication. */
  readonly declaration: IAutoMovieConstructionSource;
  /** Borrowed loft findings retained separately from each query's findings. */
  readonly diagnostics: readonly IAutoMovieLoftContract.IDiagnostic[];
  /** One position at the original station in mm and phase in radians. */
  readonly point: (
    station: number,
    phase: number,
  ) => IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null>;
  /** Ordered section positions at one station in mm and phases in radians. */
  readonly section: (
    station: number,
    phases: readonly number[],
  ) => IAutoMovieResult<AutoMovieVector3Tuple[], IAutoMovieGeometryError, null>;
}
