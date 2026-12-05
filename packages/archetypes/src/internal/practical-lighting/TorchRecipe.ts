import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTorch } from "../../props/AutoMovieArchetypeTorch";

/*
 * The recipe values AutoMovieArchetypeTorch publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Shared head diameter for both models, 0.057 metres. */
const HEAD_DIAMETER: number = 0.057;

/** Estimated axial length of the wider head, 0.04 metres. */
const HEAD: number = 0.04;

/** Authored switch travel toward the barrel, 0.002 metres. */
const PRESS: number = 0.002;

/** Units used by both recorded flashlight models. */
const UNITS: Readonly<
  Record<
    AutoMovieArchetypeTorch.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};

/**
 * Whole flashlight dimensions and masses with batteries. The models
 * share the same barrel diameter. The 2-cell model is the seedless default.
 *
 * @see https://maglite.com/pages/specifications-maglite-2-cell-d-led-flashlight
 * @see https://maglite.com/pages/specifications-maglite-3-cell-d-led-flashlight
 */
const MODELS: Readonly<
  Record<AutoMovieArchetypeTorch.Model, AutoMovieArchetypeTorch.Figures>
> = {
  twoCellD: { length: 0.254, diameter: 0.03967, mass: 0.674 },
  threeCellD: { length: 0.313, diameter: 0.03967, mass: 0.856 },
};

export const TorchRecipe = {
  HEAD_DIAMETER,
  HEAD,
  PRESS,
  UNITS,
  MODELS,
} as const;
