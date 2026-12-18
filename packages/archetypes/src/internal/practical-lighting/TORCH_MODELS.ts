import type { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";

/**
 * Whole flashlight dimensions and masses with batteries. The models
 * share the same barrel diameter. The 2-cell model is the seedless default.
 *
 * @see https://maglite.com/pages/specifications-maglite-2-cell-d-led-flashlight
 * @see https://maglite.com/pages/specifications-maglite-3-cell-d-led-flashlight
 */
export const TORCH_MODELS: Readonly<
  Record<AutoMovieArchetypeTorch.Model, AutoMovieArchetypeTorch.Figures>
> = {
  twoCellD: { length: 0.254, diameter: 0.03967, mass: 0.674 },
  threeCellD: { length: 0.313, diameter: 0.03967, mass: 0.856 },
};
