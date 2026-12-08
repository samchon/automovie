import type {
  IAutoMovieConstructionProfilePiece,
  IAutoMovieConstructionProfileSource,
} from "@automovie/interface";

/** One admitted original chart and the stations it owns. */
export type CreateConstructionProfilePhaseChart = {
  /** Physical station interval, in kernel millimetres. */
  domain: [number, number];
  /** Original clock interval and direction. */
  piece: IAutoMovieConstructionProfilePiece;
  /** Borrowed immutable generating curve. */
  curve: IAutoMovieConstructionProfileSource.ICurve;
};
