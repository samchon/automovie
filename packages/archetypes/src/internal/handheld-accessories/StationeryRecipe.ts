import { AutoMovieArchetypeBook } from "../../props/AutoMovieArchetypeBook";
import { AutoMovieArchetypeClipboard } from "../../props/AutoMovieArchetypeClipboard";
import { AutoMovieArchetypePaper } from "../../props/AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "../../props/AutoMovieArchetypePen";
import type { AutoMovieArchetypeStationery } from "../../props/AutoMovieArchetypeStationery";
import { StationeryDraw } from "./StationeryDraw";

/*
 * The recipe values AutoMovieArchetypeStationery publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace StationeryRecipe {
  /* Saved stationery selectors in gallery order. */
  export const KINDS: typeof StationeryDraw.KINDS = StationeryDraw.KINDS;

  /*
   * Named factories keyed by saved kind. Paper and map share the paper factory and use distinct formats.
   */
  export const PRODUCERS = {
    book: AutoMovieArchetypeBook.create,
    paper: AutoMovieArchetypePaper.create,
    pen: AutoMovieArchetypePen.create,
    clipboard: AutoMovieArchetypeClipboard.create,
    map: AutoMovieArchetypePaper.create,
  } as const satisfies Readonly<
    Record<AutoMovieArchetypeStationery.Kind, unknown>
  >;

  /* Mapping from saved `paper` to `sheet` and saved `map` to `foldedMap`. */
  export const PRODUCER_VARIANTS: Readonly<AutoMovieArchetypeStationery.IProducerVariants> =
    {
      paper: "sheet",
      map: "foldedMap",
    };
}
