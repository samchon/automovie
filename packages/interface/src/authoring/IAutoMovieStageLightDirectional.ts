import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieLightShadow } from "../scene/IAutoMovieLightShadow";
import type { IAutoMovieStageLight } from "./IAutoMovieStageLight";

/** A parallel, infinitely distant source. */
export interface IAutoMovieStageLightDirectional
  extends IAutoMovieStageLight.IBase {
  /** Discriminator of a parallel source. */
  type: "directional";

  /** Finite nonzero world aim; local -Z is aligned with this vector. */
  direction: IAutoMovieVector3;

  /** An infinitely distant source has no world position. */
  position?: never;

  /** Parallel illumination has no distance cutoff. */
  range?: never;

  /** A parallel source has no cone. */
  coneAngle?: never;

  /** A parallel source has no panel width. */
  width?: never;

  /** A parallel source has no panel height. */
  height?: never;

  /** Enabling shadows requires the shadow-map tuning record. */
  castShadow?: boolean;

  /** Allowed only with castShadow true. */
  shadow?: IAutoMovieLightShadow;
}
