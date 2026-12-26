import type {
  IAutoMovieOrientedPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

/** An outline at one point of a route of straight lengths. */
export interface IMitredRing {
  /** The square section of the stretch that ends here, or of the first one. */
  readonly frame: IAutoMovieOrientedPlane;
  /** Metres along the centre line. */
  readonly along: number;
  /** The corners of the outline in its order. Between two stretches they lie in the plane that halves the turn. */
  readonly points: readonly IAutoMovieVector3[];
}
