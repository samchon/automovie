/**
 * A head's tines when its author states none: how many, a gap in widths of one, and how deep
 * their common root sits in the head bar, a share of the bar, which hides it.
 */
export const RAKE_COMB = {
  tines: 14,
  gap: 3,
  root: 0.25,
} as const satisfies Readonly<Record<string, number>>;
