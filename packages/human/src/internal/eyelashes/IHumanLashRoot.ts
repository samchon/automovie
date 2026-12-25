import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * One lash bound to the skin of its lid margin.
 *
 * The root lies on a skin triangle. The shaft is laid in the rest skin's axes and
 * turns with the place of its root about the eye (`sampleHumanLashShafts`).
 */
export interface IHumanLashRoot {
  /** The wearer's side. */
  side: "left" | "right";

  /** The lid. */
  row: "upper" | "lower";

  /** Index in the row, medial to lateral. */
  order: number;

  /** Body vertices of the triangle. */
  corners: readonly [number, number, number];

  /** Barycentric weights of `corners`. */
  weights: readonly [number, number, number];

  /** The root on the rest skin, metres. */
  seat: AutoMovieVector3Tuple;

  /** Lateral lean of the direction the root turns by, over its forward part. */
  fan: number;

  /**
   * Shaft length along its centreline, metres.
   *
   * @exclusiveMinimum 0
   */
  length: number;

  /** Points of the shaft from the root in the axes of the rest skin, three each, metres. */
  path: Float64Array;

  /**
   * Radius at the root, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;
}
