/**
 * Tolerances to which a step closes in on a wish. More accuracy is no gain.
 *
 * A wish is met within its whole tolerance, as `isMet` tells. A step goes straight where a wish
 * bends, so it aims at a tenth and leaves the rest for the way that the next step bends off.
 */
export const MET: number = 0.1;
