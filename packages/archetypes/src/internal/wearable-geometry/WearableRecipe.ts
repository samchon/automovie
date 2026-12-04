import { AutoMovieArchetypeCyclingHelmet } from "../../props/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeHat } from "../../props/AutoMovieArchetypeHat";
import { AutoMovieArchetypeSpectacles } from "../../props/AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeWatch } from "../../props/AutoMovieArchetypeWatch";
import type { AutoMovieArchetypeWearable } from "../../props/AutoMovieArchetypeWearable";
import { KINDS as WORN_PROP_DRAW_KINDS } from "./WornPropDraw";

/*
 * The recipe values AutoMovieArchetypeWearable publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/* Accepted saved selectors in gallery order. */
const KINDS: typeof WORN_PROP_DRAW_KINDS = WORN_PROP_DRAW_KINDS;

/* Maps each saved selector to its narrow named authoring factory. */
const PRODUCERS = {
  watch: AutoMovieArchetypeWatch.create,
  hat: AutoMovieArchetypeHat.create,
  spectacles: AutoMovieArchetypeSpectacles.create,
  helmet: AutoMovieArchetypeCyclingHelmet.create,
} as const satisfies Readonly<
  Record<AutoMovieArchetypeWearable.Kind, unknown>
>;

export const WearableRecipe = {
  KINDS,
  PRODUCERS,
} as const;
