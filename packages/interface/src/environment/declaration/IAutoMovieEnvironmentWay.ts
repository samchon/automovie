import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A way that a placed model offers between two places, such as over its deck, through
 * its gate or up its moving steps. The model draws and bears it, and the way says only
 * where one passes.
 */
export interface IAutoMovieEnvironmentWay {
  /** Name of the way, unique among those of the model. */
  id: string;

  /** Anchor of the place where it begins. */
  from: readonly [entry: string, ...anchors: string[]];

  /** Anchor of the place where it ends. */
  to: readonly [entry: string, ...anchors: string[]];

  /**
   * Its middle line on the ground of the way, from `from` to `to`: places in metres in
   * the model's space, or names of the object's own anchors, such as a site of the
   * model at rest. A site with an area is ground that a body walks on.
   */
  points: readonly [
    IAutoMovieVector3 | string,
    IAutoMovieVector3 | string,
    ...(IAutoMovieVector3 | string)[],
  ];

  /**
   * Clear width along the line, metres. Absent, it is the least size across the line
   * of the sites that `points` names, of which one needs an area.
   *
   * @exclusiveMinimum 0
   */
  width?: number;

  /**
   * Clear height over the line, metres; open to the sky when absent.
   *
   * @exclusiveMinimum 0
   */
  height?: number;

  /** Allowed traversal. Omission permits either direction. */
  direction?: "from-to" | "to-from" | "both";

  /**
   * The joints of the model that open and close the way. Absent, it is always open.
   *
   * @minItems 1
   * @uniqueItems
   */
  joints?: readonly string[];
}
