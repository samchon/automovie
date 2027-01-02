import type { AutoMovieArchetypeTree } from "../../../templates/nature/AutoMovieArchetypeTree";
import { TREE_OAK_WOOD } from "./TREE_OAK_WOOD";
import { TREE_FIR_WOOD } from "./TREE_FIR_WOOD";

export const TREE_FORMS: Readonly<Record<AutoMovieArchetypeTree.Kind, AutoMovieArchetypeTree.IForm>> = {
  whiteOak: {
    root: { spread: 1.386 },
    wood: TREE_OAK_WOOD,
    leaf: { seed: 1, length: 0.12, width: 0.06, widest: 0.42, count: 12, start: 0.3, pitch: 35, scaled: true, vary: 0.2 },
    colors: { bark: "#6b4a2b", leaf: "#4f6b3a" },
  },
  douglasFir: {
    root: { spread: 1.244 },
    wood: TREE_FIR_WOOD,
    leaf: { seed: 2, length: 0.08, width: 0.02, widest: 0.42, count: 16, start: 0.25, pitch: 40, scaled: true, vary: 0.2 },
    colors: { bark: "#6b4a2b", leaf: "#35503a" },
  },
};
