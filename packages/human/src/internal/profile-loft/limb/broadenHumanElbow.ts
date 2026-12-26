/**
 * ESTIMATE: breadth over the skin of an extended elbow against its girth, within 0.02. The upper end comes from
 * the girth of the 1988 army survey and the depth in magnetic resonance pictures (PMC11782736), the lower one from
 * the pressed breadth of McConville et al. 1980 and Young et al. 1983 with the tissue that a caliper presses away.
 */
const SHARE: number = 0.29;
/** ESTIMATE: skin and fat that a caliper presses away on both sides together, in millimetres, from ultrasound beside the elbow (Lymphology 41, 2008, 167). */
const PRESSED: number = 4;

/**
 * Breadth of an elbow over the skin of both epicondyles, in millimetres. An elbow is deeper than broad, and its tape
 * gives the depth.
 *
 * @param girth Tape round the extended elbow, over the olecranon.
 * @param bone Breadth of the elbow with a caliper pressed on both epicondyles, which the skin never falls short of.
 */
export function broadenHumanElbow(girth: number, bone: number): number {
  return Math.max(SHARE * girth, bone + PRESSED);
}
