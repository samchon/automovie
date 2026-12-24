import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";

/**
 * A spray of a conifer's needles as one flat blade, sized against its limbs.
 *
 * Length, count, start, angle and size variance are those of ez-tree's
 * `pine_large.json` leaves (`dcf309bd86`), whose blade stands for a shoot with its
 * needles. The spray's width and where it is widest are authored.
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
