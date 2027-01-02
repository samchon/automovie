import type { AutoMovieArchetypeTree } from "../../../templates/nature/AutoMovieArchetypeTree";

export const TREE_JENKINS: Readonly<Record<AutoMovieArchetypeTree.Kind, AutoMovieArchetypeTree.IEquation>> = {
  whiteOak: { b0: -2.0127, b1: 2.4342, stemWood: [-0.3065, -5.424], stemBark: [-2.0129, -1.6805] },
  douglasFir: { b0: -2.2304, b1: 2.4435, stemWood: [-0.3737, -1.8055], stemBark: [-2.098, -1.1432] },
};
