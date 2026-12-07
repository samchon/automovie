import { SUPPORT_TOLERANCE } from "../internal/built-environment-limits/SUPPORT_TOLERANCE";

/**
 * Default contact slack, in metres, for building support queries.
 *
 * `AutoMovieEngineBuiltEnvironment.environmentSupportStatus` and `AutoMovieEngineBuiltEnvironment.environmentSupportSweep` use it
 * when the caller states no tolerance. It equals the placement epsilon the prop
 * kernel judges its own contact with, so an unqualified building relation and
 * an unqualified prop relation call the same distance "touching".
 */
export const AutoMovieEngineSupportTolerance: number = SUPPORT_TOLERANCE;
