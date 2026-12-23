import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";

/**
 * The walks of the animals that the scenes and the motion profile move.
 *
 * `reference` is the height of the withers, in metres, at which the clock of
 * `AutoMovieMotionQuadrupedGait.WALK` was measured. `lag` is the share of a stride by which a
 * hind foot lands before the fore foot of its side.
 *
 * @todo Waits for `AutoMovieMotionQuadrupedGait.WALK` to publish both beside each kind's clock, with
 *   their source. Then a composition names only the kind and this table goes.
 */
export const GALLERY_GAITS = {
  equine: { type: "equine", reference: 1.6 },
  dog: { type: "walk", rows: "dog", reference: 0.55, lag: 0.15 },
  ox: { type: "walk", rows: "ox", reference: 1.2, lag: 0.22450064886615764 },
} as const satisfies Record<string, IPlaygroundComposition.Gait>;
