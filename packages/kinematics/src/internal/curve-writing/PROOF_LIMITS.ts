/** How long a span is divided for its bound alone, where the places that were read hold already. */
export const PROOF_LIMITS = {
  /**
   * How often one span is halved. The rest of a cubic falls by the fourth power of the time, so four halvings leave
   * 1/65536 of it. A span that needs more is one whose bound says little of the movement.
   */
  halvings: 4,

  /** Spans that a bound left open after all halvings, after which no other one is halved for it. */
  unmet: 16,
} as const;
