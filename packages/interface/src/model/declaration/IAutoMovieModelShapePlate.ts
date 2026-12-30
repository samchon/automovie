import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A flat or curved plate that runs from one anchor to another and lies on the line between
 * them: a gun's stock, a ramp, a shelf between two edges.
 *
 * The anchors give its length and place, so no connection places it. Its local
 * `+Z` runs from `from` to `to`, its X is `across` made square to that, and its
 * origin is its centre. Its `+Y`, the side `above` names, is `+Z` cross X: with
 * the model's X across, upward on a run toward the model's `+Z` and downward on
 * one toward `-Z`. A run along `across` has no such frame.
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
   * Thickness in metres, along local Y when flat and radial when curved.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /**
   * Bend the width into a circular arc. The outer arc has chord `width`
   * and its midpoint lies on the line from `from` to `to`. The sagitta
   * is the distance in metres from that midpoint to the chord, at most
   * half the width. The centre of curvature lies on the side given by
   * `lies`. The thickness must be less than the outer radius.
   * Absent, the plate is flat.
   *
   * @exclusiveMinimum 0
   */
  sagitta?: number;

  /** Where the line starts; its orientation is ignored. */
  from: IAutoMovieModelAnchor;

  /** Where the line ends; its orientation is ignored. */
  to: IAutoMovieModelAnchor;

  /**
   * The direction its width lies along, in the model's axes at rest, of any
   * nonzero length, made square to the line as `x_dir` is to `z_dir`: `{ x: 0, y:
   * 1, z: 0 }` stands a flat bar up on its edge along a run across the model.
   * The model's X when absent.
   */
  across?: IAutoMovieVector3;

  /**
   * The side of the line the board lies on. `above` puts its lower face on the
   * line, `below` its upper face.
   */
  lies: "above" | "below";
}
