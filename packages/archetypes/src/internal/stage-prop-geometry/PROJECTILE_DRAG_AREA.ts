import type { IAutoMovieModelLaw } from "@automovie/interface";

/**
 * A launched body's drag reference area, square metres: the cross-section of
 * the sphere or the shaft, a circle of its diameter.
 */
export const PROJECTILE_DRAG_AREA: IAutoMovieModelLaw<"diameter"> = {
  terms: [{ factor: Math.PI / 4, powers: { diameter: 2 } }],
};
