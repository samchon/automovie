/**
 * How far two surfaces of any kind are apart, or how far they have to be moved out of each
 * other, with the place on each of them.
 *
 * @module
 */
export type { ISurfaceGap } from "../internal/surface-gap/ISurfaceGap";
export type { ISurfaceGapBend } from "../internal/surface-gap/ISurfaceGapBend";
export type { ISurfaceGapBody } from "../internal/surface-gap/ISurfaceGapBody";
export type { ISurfaceGapCurvature } from "../internal/surface-gap/ISurfaceGapCurvature";
export type { ISurfaceGapDrift } from "../internal/surface-gap/ISurfaceGapDrift";
export type { ISurfaceGapDriftKnown } from "../internal/surface-gap/ISurfaceGapDriftKnown";
export type { ISurfaceGapDriftRow } from "../internal/surface-gap/ISurfaceGapDriftRow";
export type { ISurfaceGapDriftUndecided } from "../internal/surface-gap/ISurfaceGapDriftUndecided";
export type { ISurfaceGapPoints } from "../internal/surface-gap/ISurfaceGapPoints";
export type { ISurfaceGapShares } from "../internal/surface-gap/ISurfaceGapShares";
export type { ISurfaceGapTriangle } from "../internal/surface-gap/ISurfaceGapTriangle";
export type { ISurfaceGapTurn } from "../internal/surface-gap/ISurfaceGapTurn";
export type { ISurfaceGapTurnChange } from "../internal/surface-gap/ISurfaceGapTurnChange";
export type { ISurfaceGapTurnSpan } from "../internal/surface-gap/ISurfaceGapTurnSpan";
export type { ISurfaceGapWorkspace } from "../internal/surface-gap/ISurfaceGapWorkspace";
export { boundSurfaceGapCurvature } from "../internal/surface-gap/boundSurfaceGapCurvature";
export { boundSurfaceGapTurn } from "../internal/surface-gap/boundSurfaceGapTurn";
export { checkSurfaceGap } from "../internal/surface-gap/checkSurfaceGap";
export { createSurfaceGap } from "../internal/surface-gap/createSurfaceGap";
export { createSurfaceGapTriangle } from "../internal/surface-gap/createSurfaceGapTriangle";
export { createSurfaceGapWorkspace } from "../internal/surface-gap/createSurfaceGapWorkspace";
export { fillSurfaceGapTriangle } from "../internal/surface-gap/fillSurfaceGapTriangle";
export { prepareSurfaceGap } from "../internal/surface-gap/prepareSurfaceGap";
export { readSurfaceGap } from "../internal/surface-gap/readSurfaceGap";
export { readSurfaceGapDrift } from "../internal/surface-gap/readSurfaceGapDrift";
