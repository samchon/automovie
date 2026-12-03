import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** One sampled violation of the permitted depth, with its witness. */
export interface IAutoMovieSweptCapsuleCollisionSampled {
  /** One sampled violation within a checked interval. */
  success: true;

  /**
   * `confirmed` when every capsule is the displayed solid, `proxy` when a
   * proxy capsule participates.
   */
  type: "confirmed" | "proxy";
  /** Seconds of the actual sample, on the input clock. */
  seconds: number;
  /** Enclosing interval start on the input clock. */
  startSeconds: number;
  /** Enclosing interval end on the input clock. */
  endSeconds: number;
  /**
   * Measured distance between the chosen axis points, less the two radii, in
   * metres.
   */
  separation: number;
  /**
   * World-metre contact witness between the axis points, weighted by the two
   * radii.
   */
  point: IAutoMovieVector3;
  /** Intervals examined before finding the sample. */
  compared: number;
}
