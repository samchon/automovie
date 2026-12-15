import type { AutoMovieArchetypeEquineLibertyCue } from "../../animals/equine/AutoMovieArchetypeEquineLibertyCue";

/**
 * The kinds of the liberty rows.
 */
export const EQUINE_LIBERTY_CONSTANTS_KINDS: ReadonlySet<string> = new Set<
  AutoMovieArchetypeEquineLibertyCue.Row["kind"]
>(["bow", "kneel", "sit"]);
