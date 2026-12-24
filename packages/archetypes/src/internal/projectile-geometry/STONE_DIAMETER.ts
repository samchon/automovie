import type { IAutoMovieModelLaw } from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";

/**
 * Diameter of a solid ball by its mass and its specific gravity, which is counted against
 * water of 1000 kg in each cubic metre. The roots are taken apart, so that a volume
 * between them can neither overflow nor vanish.
 *
 * @reference The inverse of the mass of a solid sphere in Newton f895949fd4a4
 *   newton/_src/geometry/inertia.py:169-189.
 */
export const STONE_DIAMETER: IAutoMovieModelLaw<AutoMovieArchetypeProjectile.Dimension> = {
  source: "Solid sphere of a specific gravity",
  inputs: [
    { dimension: "mass", unit: "kg", minimum: 0 },
    { dimension: "gravity", unit: "", minimum: 0 },
  ],
  value: {
    operator: "/",
    left: {
      operator: "*",
      left: { function: "cbrt", of: 6 / (Math.PI * 1000) },
      right: { function: "cbrt", of: { dimension: "mass" } },
    },
    right: { function: "cbrt", of: { dimension: "gravity" } },
  },
  unit: "m",
};
