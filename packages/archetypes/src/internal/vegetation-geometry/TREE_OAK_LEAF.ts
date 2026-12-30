import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * A white oak leaf, 12.5 to 21.5 cm long and 7 to 11.5 cm wide (Wikipedia,
 * "Quercus alba", citing the species' leaf description), at the middle of both
 * ranges.
 *
 * Where the leaf is widest along its length is estimated.
 *
 * @reference [ez-tree](https://github.com/dgreenheck/ez-tree): the count, start, angle and
 *   size variance of the twigs of its medium oak. The count stands for a cluster of leaves,
 *   not a measured number
 */
export const TREE_OAK_LEAF: Readonly<AutoMovieArchetypeTree.ILeaf> = {
  seed: 35729,
  length: scaled<never>(0.5, sum<never>(0.125, 0.215)),
  width: scaled<never>(0.5, sum<never>(0.07, 0.115)),
  widest: 0.5,
  count: 18,
  start: 0.16,
  pitch: 42,
  scaled: false,
  vary: 0.7,
};
