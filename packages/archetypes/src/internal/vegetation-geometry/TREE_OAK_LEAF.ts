import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";

/**
 * A white oak leaf, 12.5 to 21.5 cm long and 7 to 11.5 cm wide (Wikipedia,
 * "Quercus alba", citing the species' leaf description), at the middle of both
 * ranges.
 *
 * Where the leaf is widest along its length is authored.
 *
 * @reference dgreenheck/ez-tree `dcf309bd86` (MIT), `src/lib/presets/oak_medium.json`,
 *   `leaves`: the twigs' count, start, angle and size variance. The count stands for
 *   a cluster of leaves, not a measured number.
 */
export const TREE_OAK_LEAF: Readonly<AutoMovieArchetypeTree.ILeaf> = {
  seed: 35729,
  length: (0.125 + 0.215) / 2,
  width: (0.07 + 0.115) / 2,
  widest: 0.5,
  count: 18,
  start: 0.16,
  pitch: 42,
  scaled: false,
  vary: 0.7,
};
