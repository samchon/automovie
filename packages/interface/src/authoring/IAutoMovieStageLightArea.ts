import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStageLight } from "./IAutoMovieStageLight";

/** A rectangular emitting panel with extent-dependent falloff. */
export interface IAutoMovieStageLightArea extends IAutoMovieStageLight.IBase {
  /** Discriminator of an area panel. */
  type: "area";

  /** Finite nonzero world aim; local -Z is aligned with this vector. */
  direction: IAutoMovieVector3;

  /** Finite world centre in metres. */
  position: IAutoMovieVector3;

  /** Panel extent determines falloff without a separate cutoff. */
  range?: never;

  /** A rectangular panel has no spot cone. */
  coneAngle?: never;

  /**
   * Finite positive panel width along local X, in metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Finite positive panel height along local Y, in metres.
   *
   * @exclusiveMinimum 0
   */
  height: number;

  /**
   * No shadow is staged for an area light yet.
   *
   * @todo Waits for the compiler to lower `castShadow` and `shadow` of
   *   `IAutoMovieAreaLight` from a stage. Then both fields take the types they
   *   have on a spot light.
   */
  castShadow?: never;

  /** Comes with {@link castShadow}. */
  shadow?: never;
}
