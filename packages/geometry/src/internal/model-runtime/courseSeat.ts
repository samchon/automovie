/**
 * How far the ends of a rigid link that stands on its track may part from its length, metres.
 *
 * It says where the search for a place on the track ends, and it is no gap that a joint may have.
 * Links that share a pin are hinged to each other and part nowhere. The share of 1e-4 is a
 * fiftieth of the 0.5 % that a place and a size may miss, so the seat of a link and the straight
 * way between two rows of its travel keep that limit together at every size. Links longer than
 * 5 mm are seated closer, within 5e-7 m.
 *
 * @param link Length of the link, metres.
 */
export function courseSeat(link: number): number {
  return Math.min(5e-7, 1e-4 * link);
}
