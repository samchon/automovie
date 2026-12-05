/*
 * The two-bone geometry of a stepping leg, read without solving it: where the
 * knee's bend puts the shank and the thigh for a hip and an ankle, by the law
 * of cosines on the segment lengths.
 */

/**
 * Degrees a foot keeps inside the ankle's plantar limit (`PLANTAR`) and its
 * dorsal one, loaded or unloaded (`AutoMovieEngineAnkleDorsiflexion`).
 */
export const WALK_LEG_ANKLE: number = 2;
