import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

/** One certified pure Cartesian sample, without incident-face metadata. */
export interface IConstructionBoundaryFact {
  readonly surface: IAutoMovieSolidSurface;
  /** Coordinates in this authority's native chart, including signed zero. */
  readonly u: number;
  readonly v: number;
  /** Detached world millimetres. */
  readonly position: AutoMovieVector3Tuple;
}
