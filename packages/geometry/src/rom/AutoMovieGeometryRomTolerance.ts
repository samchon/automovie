import { ROM_TOLERANCE } from "../internal/joint-rom/ROM_TOLERANCE";

/**
 * Degrees past a joint's range of motion still read as within it.
 *
 * It is the range verdict's tolerance and a solver's angular resolution. On a
 * 0.87 m leg it moves the knee 0.15 mm, finer than every millimetre verdict.
 */
export const AutoMovieGeometryRomTolerance: number = ROM_TOLERANCE;
