import { AutoMovieArchetypeBook } from "../../props/AutoMovieArchetypeBook";
import { AutoMovieArchetypeClipboard } from "../../props/AutoMovieArchetypeClipboard";
import { AutoMovieArchetypePaper } from "../../props/AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "../../props/AutoMovieArchetypePen";
import type { AutoMovieArchetypeStationery } from "../../props/AutoMovieArchetypeStationery";

/**
 * Named factories keyed by saved kind. Paper and map share the paper factory and use distinct formats.
 */
export const STATIONERY_PRODUCERS = {
  book: AutoMovieArchetypeBook.create,
  paper: AutoMovieArchetypePaper.create,
  pen: AutoMovieArchetypePen.create,
  clipboard: AutoMovieArchetypeClipboard.create,
  map: AutoMovieArchetypePaper.create,
} as const satisfies Readonly<
  Record<AutoMovieArchetypeStationery.Kind, unknown>
>;
