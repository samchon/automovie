import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";

/** The discrete choices a gate is made by. */
export interface IGateChoices {
  /** The cabinet and barrier arrangement. */
  kind: AutoMovieArchetypeGate.Kind;

  /** The nominal lane width, which each kind offers from its own catalogue. */
  lane?: AutoMovieArchetypeGate.Passage;
}
