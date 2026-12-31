import type { AutoMovieArchetypeWheelchair } from "../../../../templates/vehicles/AutoMovieArchetypeWheelchair";
import { kindsOf } from "../authored-measures/kindsOf";

/*
 * The recipe values AutoMovieArchetypeWheelchair publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Every kind. */
export const WHEELCHAIR_RECIPE_KINDS: readonly AutoMovieArchetypeWheelchair.Kind[] = kindsOf<AutoMovieArchetypeWheelchair.Kind>(
  {
    selfPropelled: true,
    transport: true,
  },
);
