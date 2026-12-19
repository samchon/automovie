/*
 * Shortest distance, in metres, two consecutive route stations may sit apart: a
 * shorter leg is a point, as `pointOnWallSegment` of pascalorg/editor `d1a23f1`
 * (`packages/core/src/systems/wall/wall-mitering.ts`, MIT, Copyright (c) 2026
 * Pascal Group Inc.) takes a wall shorter than `1e-9`.
 */
export const ROUTE_EPSILON: number = 1e-9;
