import { AutoMovieArchetypeCyclingHelmet } from "../../props/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeHat } from "../../props/AutoMovieArchetypeHat";
import { AutoMovieArchetypeSpectacles } from "../../props/AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeWatch } from "../../props/AutoMovieArchetypeWatch";
import type { AutoMovieArchetypeWearable } from "../../props/AutoMovieArchetypeWearable";

/** Maps each saved selector to its narrow named authoring factory. */
export const WEARABLE_PRODUCERS = {
  watch: AutoMovieArchetypeWatch.create,
  hat: AutoMovieArchetypeHat.create,
  spectacles: AutoMovieArchetypeSpectacles.create,
  helmet: AutoMovieArchetypeCyclingHelmet.create,
} as const satisfies Readonly<
  Record<AutoMovieArchetypeWearable.Kind, unknown>
>;
