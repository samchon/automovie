/*
 * Shortest length, in metres, of the leg between two consecutive route
 * stations: a shorter leg is a point with no direction, as `pointOnWallSegment`
 * and `getWallBoundaryFrame` of pascalorg/editor `d1a23f1`
 * (`packages/core/src/systems/wall/wall-mitering.ts`, MIT, Copyright (c) 2026
 * Pascal Group Inc.) take a wall whose length `L < 1e-9` for one.
 */
export const ROUTE_EPSILON: number = 1e-9;
