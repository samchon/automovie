import type { AutoMovieArchetypeWheelchair } from "../../vehicles/land/AutoMovieArchetypeWheelchair";

/*
 * The recipe values AutoMovieArchetypeWheelchair publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Every kind. */
export const WHEELCHAIR_RECIPE_KINDS: readonly AutoMovieArchetypeWheelchair.Kind[] = [
  "selfPropelled",
  "transport",
];
