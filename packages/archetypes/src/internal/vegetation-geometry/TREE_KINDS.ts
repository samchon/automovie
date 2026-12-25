import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind, for a caller that reads one at run time. */
export const TREE_KINDS: readonly AutoMovieArchetypeTree.Kind[] = kindsOf<AutoMovieArchetypeTree.Kind>(
  {
    whiteOak: true,
    douglasFir: true,
  },
);
