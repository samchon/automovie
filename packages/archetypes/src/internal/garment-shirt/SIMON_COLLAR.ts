import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";

/**
 * Shape of a shirt collar's leaf, the defaults of the source's options with the shares
 * that its draft states itself. Every length is a share of half the collar.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/simon/src/options.mjs`:
 *   `collarAngle`, `collarBend` and `collarFlare`.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/simon/src/collar.mjs`
 *   28-49: the handles and the hinge, stated there as shares of the whole length.
 */
export const SIMON_COLLAR: Shirt.ILeaf = {
  /** Degrees between the seam and the front edge that runs up to the collar's point. */
  angle: 85,

  /** Degrees that the free edge rises from its hinge to that point. */
  flare: 3.5,

  /** How far the seam falls from the centre back to its ends. */
  bend: 2 * 0.035,

  /** Where the handle of the seam lies. */
  handle: 2 * 0.35,

  /** Where the straight middle of the free edge ends, and how far its handle reaches from there. */
  hinge: 2 * 0.25,
  roll: 2 * 0.1,
};
