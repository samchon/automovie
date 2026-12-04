import { AutoMovieArchetypeCigarette } from "../../props/AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeLighter } from "../../props/AutoMovieArchetypeLighter";
import type { AutoMovieArchetypeSmoking } from "../../props/AutoMovieArchetypeSmoking";
import { SmokingPropDraw } from "./SmokingPropDraw";

/*
 * The recipe values AutoMovieArchetypeSmoking publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace SmokingRecipe {
  /* The original kinds for the saved smoking prop recipe. */
  export const KINDS: typeof SmokingPropDraw.KINDS = SmokingPropDraw.KINDS;

  /* The named producer selected by each saved kind. */
  export const PRODUCERS = {
    cigarette: AutoMovieArchetypeCigarette.create,
    lighter: AutoMovieArchetypeLighter.create,
  } as const satisfies Readonly<
    Record<AutoMovieArchetypeSmoking.Kind, unknown>
  >;
}
