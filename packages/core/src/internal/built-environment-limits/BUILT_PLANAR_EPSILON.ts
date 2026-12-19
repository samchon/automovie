/*
 * Length, in metres, at or below which a planar edge is a point with no
 * direction, as `pointOnWallSegment` and `getWallBoundaryFrame` of
 * pascalorg/editor `d1a23f1` (`packages/core/src/systems/wall/wall-mitering.ts`,
 * MIT, Copyright (c) 2026 Pascal Group Inc.) take a wall whose length
 * `L < 1e-9` for one. The source states it for a length only.
 */
export const BUILT_PLANAR_EPSILON: number = 1e-9;
