import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "../../geometry";

/**
 * A camera that puts two regions on two picture points, seen from a stated
 * direction. Refused when no distance does so with the shot's lens.
 */
export interface IAutoMovieShotPair {
  readonly type: "pair";
  readonly location?: IAutoMovieCompilerLocation;
  /** Ordered distinct region ids. */
  readonly regions: readonly [string, string];
  /** Corresponding unit picture points, right and down from top left. */
  readonly points: readonly [IAutoMovieVector2, IAutoMovieVector2];
  /** Horizontal angle in radians from the first region toward the second. */
  readonly theta: number;
  /** Elevation in radians, positive above the region plane. */
  readonly phi: number;
  /** World up guide for camera roll. */
  readonly up: IAutoMovieVector3;
}
