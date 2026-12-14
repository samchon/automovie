/**
 * The most conservative-advancement reads one grid step takes before it
 * leaves the rest of the step to the grid read: a pass that grazes without
 * touching shrinks each advance, so the reads stop at a fixed count.
 */
export const CONTACT_IMPACT_SCAN_CONTINUOUS: number = 64;
