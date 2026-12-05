/**
 * A recovery step's swing time by its direction from the heading, seconds:
 * the single steps at the threshold of balance recovery forward, sideways
 * (the mean of the dominant and non-dominant sides, 184 and 167 ms) and
 * backward (Telonio, Cyr, Moglo and Smeesters 2005, ISB XXth Congress 430).
 */
export const STAGGER_STEP_TIME: Readonly<Record<STEPTIMEEntryItem, number>> = {
  forward: 0.238,
  side: 0.1755,
  backward: 0.193,
};

/**
 * The alternatives of `STEPTIMEEntryItem`'s site.
 */
type STEPTIMEEntryItem = "forward" | "side" | "backward";
