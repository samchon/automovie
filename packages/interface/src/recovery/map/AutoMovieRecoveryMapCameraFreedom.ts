/**
 * What of one camera a map refinement may change.
 *
 * - `fixed`: a known camera that stays where it is.
 * - `direction`: a camera at unit distance from the origin, whose orientation
 *   and direction are unknown. It gives the map a scale that pixels do not see.
 * - `free`: orientation and position are unknown.
 */
export type AutoMovieRecoveryMapCameraFreedom = "fixed" | "direction" | "free";
