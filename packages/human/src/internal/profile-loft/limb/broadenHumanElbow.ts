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
/**
 * ESTIMATE: breadth over the skin of an extended elbow against its girth. Six scanned forearms have 0.96 of their greatest
 * breadth at the joint (ellipses at 17 levels, PMC8079810), which is this share on the average woman and man. The girth of the
 * 1988 army survey with the depth in magnetic resonance pictures (PMC11782736) gives the same. The pressed breadth of
 * McConville et al. 1980 and Young et al. 1983, with the tissue that a caliper presses away, gives 0.27.
 */
const SHARE: number = 0.31;

/** ESTIMATE: skin and fat that a caliper presses away on both sides together, in millimetres, from ultrasound beside the elbow (Lymphology 41, 2008, 167). */
const PRESSED: number = 4;
