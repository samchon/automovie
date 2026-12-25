import type { IAutoMovieAreaLight } from "../../scene/IAutoMovieAreaLight";
import type { IAutoMoviePointLight } from "../../scene/IAutoMoviePointLight";
import type { IAutoMovieSpotLight } from "../../scene/IAutoMovieSpotLight";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A light that belongs to a model and rides on the part that carries it, such as the bulb
 * of a lamp or the light on a dash.
 *
 * Its id is unique among the lights of the model. It shines along the `+Y` of its anchor.
 */
export type IAutoMovieModelLight = (
  | Omit<IAutoMoviePointLight, "transform">
  | Omit<IAutoMovieSpotLight, "transform">
  | Omit<IAutoMovieAreaLight, "transform">
) & {
  /** Its place at rest, `+Y` along the way it shines. */
  at: IAutoMovieModelAnchor;
};
