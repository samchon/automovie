import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";

/**
 * Green wood's modulus of rupture in static bending, pascals: Wood Handbook,
 * FPL-GTR-190 (2010), Table 5-3a, green: oak, white, 57 MPa; Douglas-fir,
 * coast, 53 MPa (https://research.fs.usda.gov/download/treesearch/37428.pdf).
 * Stem wood's, applied to branches, so provisional.
 */
export const TREE_RUPTURE: Readonly<Record<AutoMovieArchetypeTree.Kind, number>> = {
  whiteOak: 57e6,
  douglasFir: 53e6,
};
