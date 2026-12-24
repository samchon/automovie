import type { IAutoMovieCompilerLocation } from "../../compiler";

/**
 * Closed screen rectangle containing the whole projected region.
 *
 * Godot 7c97c297793c rect2.h:134–143. Coordinates grow right and down.
 */
export interface IAutoMovieShotZone {
  readonly location?: IAutoMovieCompilerLocation;
  /**
   * Left edge as a fraction of picture width.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly left: number;
  /**
   * Right edge, at or beyond left.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly right: number;
  /**
   * Top edge as a fraction of picture height.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly top: number;
  /**
   * Bottom edge, at or below top.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly bottom: number;
}
