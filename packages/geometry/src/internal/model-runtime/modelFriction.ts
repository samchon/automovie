import type { AutoMovieModelMaterial, IAutoMovieModelProducts } from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";

/** Dry coefficients from OpenStax University Physics Volume 1, Table 6.1. */
export function modelFriction(
  contact: AutoMovieModelMaterial, support: AutoMovieModelMaterial,
): IAutoMovieModelProducts.IFriction | null {
  const source = "https://openstax.org/books/university-physics-volume-1/pages/6-2-friction";
  switch ([contact, support].sort(compareCodeUnits).join("/")) {
    case "steel/steel": return { static: 0.6, kinetic: 0.3, source };
    case "wood/wood": return { static: 0.5, kinetic: 0.3, source };
    case "concrete/rubber": return { static: 1, kinetic: 0.7, source };
    case "steel/teflon": return { static: 0.04, kinetic: 0.04, source };
    case "ice/steel": return { static: 0.04, kinetic: 0.02, source };
    case "ice/ice": return { static: 0.1, kinetic: 0.03, source };
    default: return null;
  }
}
