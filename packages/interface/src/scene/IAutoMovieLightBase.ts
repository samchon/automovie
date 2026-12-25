import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieLightShadow } from "./IAutoMovieLightShadow";

/**
 * Shared light identity, world placement, linear emission and explicitly
 * admitted shadow state.
 */
export interface IAutoMovieLightBase {
  /** Stable id. */
  id: string;

  /**
   * World placement. For directional light only the orientation matters.
   *
   * Light motion moves the position of a point, spot or area light and the
   * rotation of a directional, spot or area light, through
   * `/lights/<id>/position` and `/lights/<id>/rotation`. The color and every
   * other number of the light has its own key as address, such as
   * `/lights/<id>/coneAngle`. The scale, the identity and the shadow stay as
   * they are.
   */
  transform: IAutoMovieTransform;

  /** Light color (linear). */
  color: IAutoMovieColor;

  /**
   * Finite nonnegative photometric magnitude: illuminance in lux for
   * directional, luminous intensity in candela for point/spot and luminance in
   * nits (candela per square metre) for an area panel. Three's rectangular-area
   * power convention is luminous flux in lumens equal to intensity times width
   * times height times PI.
   *
   * @minimum 0
   */
  intensity: number;

  /**
   * Whether this source casts a shadow map; omitted casts none.
   *
   * What this light would cast, not what the frame renders: a scene's
   * `environment.shadows.enabled` is the master switch and turning it off
   * renders no shadow map for any light, which is also how the render budget
   * prices it. A scene declaring no environment renders no shadow map.
   *
   * An {@link IAutoMovieAreaLight} casts from its panel. A film with
   * `samples` takes another point of it for each sample, so the edges follow the
   * panel's own shape. A picture of one sample casts from the centre, and with
   * the `"soft"` filter its edges are as wide as a disc of the panel's area
   * makes them.
   */
  castShadow?: boolean;

  /**
   * Deterministic shadow-camera tuning, required exactly when `castShadow` is
   * true.
   */
  shadow?: IAutoMovieLightShadow;
}
