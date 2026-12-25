/**
 * The head and the profile that every javelin has where its author says nothing.
 *
 * The head's length, metres, is the middle of the rule's range. The shares of
 * the shaft's thickest diameter lie on the allowed side of the rule's four
 * gauges, 80 and 90% ahead of the grip and 90 and 40% behind it, and make a
 * slightly convex profile. They and the two ends' diameters are estimated.
 */
export const JAVELIN_SHAPE = {
  headLength: 0.29,
  tip: 0.003,
  nose: 0.7,
  headEnd: 0.79,
  front: 0.89,
  rear: 0.93,
  tail: 0.5,
  end: 0.006,
} as const;
