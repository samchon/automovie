import type { AutoMovieModelMaterial, IAutoMovieModelProducts } from "@automovie/interface";

/** Dry coefficients from OpenStax University Physics Volume 1, Table 6.1, except the labelled rock analogue. */
export function modelFriction(
  contact: AutoMovieModelMaterial, support: AutoMovieModelMaterial,
): IAutoMovieModelProducts.IFriction | null {
  const source = "https://openstax.org/books/university-physics-volume-1/pages/6-2-friction";
  switch ([contact, support].sort().join("/")) {
    // Badika et al., §2.2.1. Rounded slopes of the peak and residual
    // envelopes (tan 29.7° and tan 27.9°) for smooth cast granite on
    // concrete at 0.5–1.5 MPa. An analogue, not a loose cobble test.
    case "concrete/stone": return {
      static: 0.57, kinetic: 0.53, source: "https://doi.org/10.3390/app12115643",
    };
    case "steel/steel": return { static: 0.6, kinetic: 0.3, source };
    case "wood/wood": return { static: 0.5, kinetic: 0.3, source };
    case "concrete/rubber": return { static: 1, kinetic: 0.7, source };
    case "steel/teflon": return { static: 0.04, kinetic: 0.04, source };
    case "ice/steel": return { static: 0.04, kinetic: 0.02, source };
    case "ice/ice": return { static: 0.1, kinetic: 0.03, source };
    default: return null;
  }
}
