/*
 * Distance, in metres, below which two planar points are one, as
 * `pointOnWallSegment` of pascalorg/editor `d1a23f1`
 * (`packages/core/src/systems/wall/wall-mitering.ts`, MIT, Copyright (c) 2026
 * Pascal Group Inc.) takes a wall shorter than `1e-9` for a point.
 */
export const BUILT_PLANAR_EPSILON: number = 1e-9;
