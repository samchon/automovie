/**
 * Greatest distance, metres, that two places computed from stated numbers may
 * lie apart and still be one. It covers rounding, as `x + width` against a
 * neighbour's `x`, and no gap that an author states. `pointOnWallSegment` of
 * pascalorg/editor `d1a23f1` (`packages/core/src/systems/wall/wall-mitering.ts`,
 * MIT, Copyright (c) 2026 Pascal Group Inc.) likewise takes a wall shorter than
 * `1e-9` for a point.
 */
export const ENVIRONMENT_TOUCH: number = 1e-9;
