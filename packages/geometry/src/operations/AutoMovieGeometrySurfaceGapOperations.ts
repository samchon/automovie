/**
 * How far two surfaces of any kind are apart, or how far they have to be moved out of each
 * other, with the place on each of them.
 *
 * @module
 */
export type { ISurfaceGap } from "../internal/surface-gap/ISurfaceGap";
export type { ISurfaceGapBody } from "../internal/surface-gap/ISurfaceGapBody";
export type { ISurfaceGapPoints } from "../internal/surface-gap/ISurfaceGapPoints";
export type { ISurfaceGapTriangle } from "../internal/surface-gap/ISurfaceGapTriangle";
export type { ISurfaceGapWorkspace } from "../internal/surface-gap/ISurfaceGapWorkspace";
export { checkSurfaceGap } from "../internal/surface-gap/checkSurfaceGap";
export { createSurfaceGap } from "../internal/surface-gap/createSurfaceGap";
export { createSurfaceGapTriangle } from "../internal/surface-gap/createSurfaceGapTriangle";
export { createSurfaceGapWorkspace } from "../internal/surface-gap/createSurfaceGapWorkspace";
export { fillSurfaceGapTriangle } from "../internal/surface-gap/fillSurfaceGapTriangle";
export { prepareSurfaceGap } from "../internal/surface-gap/prepareSurfaceGap";
export { readSurfaceGap } from "../internal/surface-gap/readSurfaceGap";
