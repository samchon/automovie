/**
 * A rank of the formation: the front rank, the rear rank, or a flank (file 0
 * then the last file).
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type AutoMovieMotionHumanEnsembleRoleRank = "front" | "rear" | "flank";
