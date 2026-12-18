/** Shares of each control at which the lids' correctives are sampled. */
export const HUMAN_LID_KEYS = {
  /** Own: equal steps of the blink control from the open eye to full contact. */
  blink: [0.25, 0.5, 0.75, 1],

  /** Own: fractions of a full gaze turn, and of the wide and squint controls. */
  eye: [0.5, 1],
} as const;
