import type { IAutoMovieSwivelArcs } from "@automovie/interface";

export interface ISwivelReadingCone {
  /** The sine of whichever of flexion and abduction is the middle angle. */
  middle: IAutoMovieSwivelArcs.ISinusoid;

  /** The vector `x` of the other, its cosine times the middle angle's cosine. */
  outer: IAutoMovieSwivelArcs.ISinusoid;

  /**
   * `2 (1 + cos swingDeg)`: the least `(1 + cos f)(1 + cos a)` inside the
   * cone.
   */
  held: number;
}
