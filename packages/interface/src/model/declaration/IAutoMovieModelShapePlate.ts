import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A flat board that runs from one anchor to another and lies on the line between
 * them: a gun's stock, a ramp, a shelf between two edges.
 *
 * The anchors give its length and place, so no connection places it. Its local
 * `+Z` runs from `from` to `to`, its X is the model's lateral X made square to
 * that, and its origin is its centre. Its `+Y`, the side `above` names, is `+Z`
 * cross X: upward on a run toward the model's `+Z`, downward on one toward `-Z`.
 * A run along the model's X has no such frame.
 *
 * Follows `Plane` of build123d's `geometry.py`, which makes `x_dir` square to
 * `z_dir`, and MuJoCo's box with `fromto`.
 */
export interface IAutoMovieModelShapePlate {
  /** Discriminator. */
  type: "plate";

  /**
   * Size along local X, metres, centred on the line.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Size along local Y, metres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /** Where the line starts; its orientation is ignored. */
  from: IAutoMovieModelAnchor;

  /** Where the line ends; its orientation is ignored. */
  to: IAutoMovieModelAnchor;

  /**
   * The side of the line the board lies on. `above` puts its lower face on the
   * line, `below` its upper face.
   */
  lies: "above" | "below";
}
