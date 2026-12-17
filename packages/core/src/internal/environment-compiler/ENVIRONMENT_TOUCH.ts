/**
 * Greatest distance, metres, that two places computed from stated numbers may
 * lie apart and still be one. It covers rounding, as `x + width` against a
 * neighbour's `x`, and no gap that an author states.
 */
export const ENVIRONMENT_TOUCH: number = 1e-9;
