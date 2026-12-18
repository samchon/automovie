import type { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";

/** The discrete choices a tree is made by. */
export interface ITreeChoices {
  /** Its species. */
  kind: AutoMovieArchetypeTree.Kind;

  /** Whether it has lower branches. */
  limbs: "bare" | "branched";
}
