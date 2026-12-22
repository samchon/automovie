import type { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";

/**
 * Torches by length, barrel diameter and mass with batteries.
 *
 * @reference Maglite, 2-Cell D LED specifications,
 *   https://maglite.com/pages/specifications-maglite-2-cell-d-led-flashlight:
 *   `twoCellD`.
 * @reference Maglite, 3-Cell D LED specifications,
 *   https://maglite.com/pages/specifications-maglite-3-cell-d-led-flashlight:
 *   `threeCellD`.
 */
export const TORCH_MODELS: Readonly<
  Record<AutoMovieArchetypeTorch.Model, AutoMovieArchetypeTorch.Figures>
> = {
  twoCellD: { length: 0.254, diameter: 0.03967, mass: 0.674 },
  threeCellD: { length: 0.313, diameter: 0.03967, mass: 0.856 },
};
