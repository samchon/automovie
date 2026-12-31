import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieAreaLight } from "../scene/IAutoMovieAreaLight";
import type { IAutoMoviePointLight } from "../scene/IAutoMoviePointLight";
import type { IAutoMovieSpotLight } from "../scene/IAutoMovieSpotLight";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Light mounted on a child occurrence port inside a part assembly.
 *
 * Rides with the carrying link and shines along the port's `+Y` axis.
 */
export type IAutoMoviePartLight = (
  | Omit<IAutoMoviePointLight, "id" | "transform">
  | Omit<IAutoMovieSpotLight, "id" | "transform">
  | Omit<IAutoMovieAreaLight, "id" | "transform">
) & {
  /** Child occurrence port whose origin places the light and whose `+Y` aims it. */
  readonly at: IAutoMoviePartRef;

  /** Draw choice conditions gating whether this light applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
};
