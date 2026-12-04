import type { AutoMovieArchetypeStandingLamp } from "../../props/AutoMovieArchetypeStandingLamp";

/*
 * The recipe values AutoMovieArchetypeStandingLamp publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace StandingLampRecipe {
  /* The two accepted standing forms in table-then-floor order. */
  export const KINDS: readonly AutoMovieArchetypeStandingLamp.IParams["kind"][] =
    ["tableLamp", "floorLamp"];
}
