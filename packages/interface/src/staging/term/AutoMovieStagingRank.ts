/**
 * Order in which wishes give way. A smaller number is stronger.
 *
 * A weaker rank uses only the freedom that all stronger ranks leave. Equal
 * ranks share what is missing by their weights. Ranges, couplings and closed
 * loops of a rig stand above every rank and cannot be lowered.
 *
 * Without a stated rank these values hold:
 *
 * - 100 for a relation;
 * - 200 for a clearance;
 * - 300 for the place of a centre of mass and for support;
 * - 1000 for the first other goal, path or keys, then 1001, 1002 and so on in
 *   the author's order.
 *
 * A wish for one axis of a joint leaves its other axes free as long as it can be met. Where
 * stronger ranks do not let it be met, the other axes of that joint count beside it and stay
 * where they are, so a leg does not turn about its own length to spare its knee.
 *
 * An addition has no rank and stands below all of them. A base has none either and
 * stands below the additions.
 *
 * So a body misses a goal before it loses its balance. An author who states a
 * rank below 300 for the goal gets the reverse. The report names what was
 * missed in either case.
 */
export type AutoMovieStagingRank = number;
