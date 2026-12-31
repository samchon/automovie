/**
 * Share of a detail by which a reading may miss the loft for lack of samples.
 * ESTIMATE: a contour lands to a hundredth of a detail, and a tenth of that does not show in it.
 * The counts aim at this share. `prepareLoftSolid` states what is proved.
 */
export const LOFT_READING_MISS: number = 1e-3;
