import type { IAutoMovieVector3 } from "@automovie/interface";

/** Arc-length parameterization, peak discrete curvature, and closest-point query of a 3D polyline. */
export interface ICordWay {
  /** Total arc length from start to end (once around when closed), metres. */
  readonly length: number;

  /** Maximum discrete curvature across interior (and closing) vertices, 1/m. */
  readonly bend: number;

  /** Index of the original corner starting the segment that contains arc-length `way`. */
  readonly side: (way: number) => number;

  /** 3D point at arc-length `way` along the polyline, metres. */
  readonly at: (way: number) => IAutoMovieVector3;

  /** Arc-length coordinate along the polyline closest to `place`, metres. */
  readonly nearest: (place: IAutoMovieVector3) => number;
}
