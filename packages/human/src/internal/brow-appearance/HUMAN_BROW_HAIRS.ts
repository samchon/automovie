/**
 * Hairs of one brow and the points of each.
 *
 * @reference Humanoit src/portrait/brows.js at ab8ca9cf (MIT): `guides`, `cluster`
 *   and `segments`.
 */
export const HUMAN_BROW_HAIRS: {
  /** Locks, the nose end first. */
  readonly guides: number;

  /** Hairs of each lock. */
  readonly cluster: number;

  /** Pieces of each hair from root to tip. */
  readonly segments: number;
} = Object.freeze({ guides: 208, cluster: 3, segments: 6 });
