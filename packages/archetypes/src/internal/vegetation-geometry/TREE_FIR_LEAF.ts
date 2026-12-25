import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";

/**
 * A spray of a conifer's needles as one flat blade, sized against its limbs.
 *
 * The blade stands for a shoot with its needles. Its width and where it is
 * widest are estimated.
 *
 * @reference [ez-tree](https://github.com/dgreenheck/ez-tree): length, count, start, angle
 *   and size variance of the leaves of its large pine
 */
export const TREE_FIR_LEAF: Readonly<AutoMovieArchetypeTree.ILeaf> = {
  seed: 44166,
  length: 2.61,
  width: 1.3,
  widest: 0.4,
  count: 18,
  start: 0.076,
  pitch: 17,
  scaled: true,
  vary: 0.201,
};
