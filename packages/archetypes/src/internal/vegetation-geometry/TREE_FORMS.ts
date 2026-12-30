import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { scaled } from "../authored-measures/scaled";
import { TREE_FIR_LEAF } from "./TREE_FIR_LEAF";
import { TREE_FIR_WOOD } from "./TREE_FIR_WOOD";
import { TREE_OAK_LEAF } from "./TREE_OAK_LEAF";
import { TREE_OAK_WOOD } from "./TREE_OAK_WOOD";

/** How each kind is drawn; its colors are authored. */
export const TREE_FORMS: Readonly<
  Record<AutoMovieArchetypeTree.Kind, AutoMovieArchetypeTree.IForm>
> = {
  whiteOak: {
    root: { spread: scaled<never>(0.98, Math.SQRT2) },
    wood: TREE_OAK_WOOD,
    leaf: TREE_OAK_LEAF,
    colors: { bark: "#6b4a2b", leaf: "#4f6b3a" },
  },
  douglasFir: {
    root: { spread: scaled<never>(0.88, Math.SQRT2) },
    wood: TREE_FIR_WOOD,
    leaf: TREE_FIR_LEAF,
    colors: { bark: "#6b4a2b", leaf: "#35503a" },
  },
};
