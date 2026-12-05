/**
 * The longest recovery step by its direction from the heading, in statures:
 * the same steps' lengths, 1.032, 0.664 (0.694 and 0.634) and 0.724 m, over
 * the subjects' mean stature of 1.74 m (Telonio, Cyr, Moglo and Smeesters
 * 2005).
 */
export const STAGGER_STEP_LENGTH: Readonly<Record<STEPLENGTHEntryItem, number>> = {
  forward: 1.032 / 1.74,
  side: 0.664 / 1.74,
  backward: 0.724 / 1.74,
};

/**
 * The alternatives of `STEPLENGTHEntryItem`'s site.
 */
type STEPLENGTHEntryItem = "forward" | "side" | "backward";
