/**
 * Greatest distance, metres, that two places computed from stated numbers may
 * lie apart and still be one. It covers rounding, as `x + width` against a
 * neighbour's `x`, and no gap that an author states. Its source is not found
 * yet: pascalorg/editor `d1a23f1` (`wall-mitering.ts`) joins points within
 * `TOLERANCE = 0.001` and keeps `1e-9` for a wall too short to have a
 * direction; Holodeck `milp_utils.py` uses `EPSILON = 1e-2`; build123d
 * `fce780c` `geometry.py` uses `TOLERANCE = 1e-6` and `TOL = 1e-2`.
 */
export const ENVIRONMENT_TOUCH: number = 1e-9;
