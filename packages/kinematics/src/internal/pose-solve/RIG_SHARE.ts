/**
 * The part of the stated tolerance within which a rig keeps its own laws: sums, closed loops
 * and surfaces that lie on each other.
 *
 * Every contact behind such a law adds what is missing there to its own miss, and the whole
 * has to stay within the tolerance. A tenth leaves nine for the contacts.
 */
export const RIG_SHARE: number = 0.1;
