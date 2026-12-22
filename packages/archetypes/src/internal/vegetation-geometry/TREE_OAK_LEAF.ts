import type { IAutoMovieModelShapeFoliage } from "@automovie/interface";

/**
 * A white oak leaf, 12.5 to 21.5 cm long and 7 to 11.5 cm wide (Wikipedia,
 * "Quercus alba", citing the species' leaf description), at the middle of both
 * ranges.
 *
 * Where the leaf is widest along its length is authored. The twigs take the
 * count, start, angle and size variance of ez-tree's `oak_medium.json` leaves
 * (`dcf309bd86`), whose count stands for a cluster of leaves, not a measured
 * number.
 */
export const TREE_OAK_LEAF = {
  seed: 35729,
  length: (0.125 + 0.215) / 2,
  width: (0.07 + 0.115) / 2,
  widest: 0.5,
  twigs: { count: 18, start: 0.16, pitch: 42 },
  vary: 0.7,
} as const satisfies {
  seed: number;
  length: number;
  width: number;
  widest: number;
  twigs: Omit<IAutoMovieModelShapeFoliage.ITwigs, "type" | "part">;
  vary: number;
};
