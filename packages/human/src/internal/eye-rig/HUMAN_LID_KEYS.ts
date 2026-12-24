/** Where the lids' correctives are sampled. */
export const HUMAN_LID_KEYS = {
  /** Own: the longest way of a lid between two keys, as a share of the opening. */
  step: 0.25,

  /** Own: the fewest keys of a channel. */
  least: 2,

  /** Own: fractions of a full gaze turn. */
  gaze: [0.5, 1],

  /** Own: the greatest miss of several motions together that needs no shape of its own, metres. */
  tolerance: 0.0001,
} as const;
