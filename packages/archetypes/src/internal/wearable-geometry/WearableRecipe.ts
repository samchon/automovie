import { AutoMovieArchetypeCyclingHelmet } from "../../props/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeHat } from "../../props/AutoMovieArchetypeHat";
import { AutoMovieArchetypeSpectacles } from "../../props/AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeWatch } from "../../props/AutoMovieArchetypeWatch";
import type { AutoMovieArchetypeWearable } from "../../props/AutoMovieArchetypeWearable";
import { WornPropDraw } from "./WornPropDraw";

/*
 * The recipe values AutoMovieArchetypeWearable publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace WearableRecipe {
  /* Accepted saved selectors in gallery order. */
  export const KINDS: typeof WornPropDraw.KINDS = WornPropDraw.KINDS;

  /* Maps each saved selector to its narrow named authoring factory. */
  export const PRODUCERS = {
    watch: AutoMovieArchetypeWatch.create,
    hat: AutoMovieArchetypeHat.create,
    spectacles: AutoMovieArchetypeSpectacles.create,
    helmet: AutoMovieArchetypeCyclingHelmet.create,
  } as const satisfies Readonly<
    Record<AutoMovieArchetypeWearable.Kind, unknown>
  >;
}
