import type { AutoMovieArchetypeZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";

/**
 * Size of a pouch whose author states no other. The opening, the height and the
 * gusset are the cited pattern's; the rest is authored.
 */
export const ZIPPER_POUCH_SIZE: Readonly<AutoMovieArchetypeZipperPouch.ISize> = {
  width: 0.21,
  depth: 0.1,
  height: 0.12,
  skin: 0.002,
  seam: 0.027,
  tab: 0.008,
  tabRise: 0.009,
  travel: 0.18,
  opening: 66,
  mass: 0.06,
};
