/** The `type: "angle"` variant of `IAutoMovieConstructionOutlineParameter`. */
export interface IAutoMovieConstructionOutlineParameterAngle {
  /** Angle 2 asin(sqrt((s-bottom)/(top-bottom))) on the endpoint interval. */
  type: "angle";

  /** Bottom parameter endpoint, metres. */
  bottom: number;

  /** Top parameter endpoint, metres, strictly above bottom. */
  top: number;
}
