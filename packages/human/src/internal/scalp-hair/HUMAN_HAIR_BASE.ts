/**
 * Flat layer that covers the scalp where combed cards part.
 *
 * ESTIMATE: no source gives these values. The gap stays above the 0.5 mm by
 * which a 10 mm chord leaves a head of 90 mm radius.
 */
export const HUMAN_HAIR_BASE: {
  /** Longest card, metres. */
  readonly length: number;

  /** Steps of a card. */
  readonly steps: number;

  /** Clearance from the skin, metres. */
  readonly gap: number;
} = Object.freeze({ length: 0.03, steps: 3, gap: 0.0008 });
