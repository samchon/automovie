import type { AutoMovieArchetypeEquineLibertyCue } from "../../../animals/AutoMovieArchetypeEquineLibertyCue";

/**
 * The kinds of the liberty rows.
 */
export const KINDS: ReadonlySet<string> = new Set<
  AutoMovieArchetypeEquineLibertyCue.Row["kind"]
>(["bow", "kneel", "sit"]);
