import type { AutoMovieArchetypeStationery } from "../../models/props/equipment/AutoMovieArchetypeStationery";
import { createBookArchetype } from "./createBookArchetype";
import { createClipboardArchetype } from "./createClipboardArchetype";
import { createPaperArchetype } from "./createPaperArchetype";
import { createPenArchetype } from "./createPenArchetype";

/**
 * Named factories keyed by saved kind. Paper and map share the paper factory and use distinct formats.
 */
export const STATIONERY_PRODUCERS = {
  book: createBookArchetype,
  paper: createPaperArchetype,
  pen: createPenArchetype,
  clipboard: createClipboardArchetype,
  map: createPaperArchetype,
} as const satisfies Readonly<
  Record<AutoMovieArchetypeStationery.Kind, unknown>
>;
