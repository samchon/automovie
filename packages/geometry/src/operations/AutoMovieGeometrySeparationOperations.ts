/**
 * How far the parts of people, props and floors are apart, or overlap.
 *
 * @module
 */
export type { IPlacedCore } from "../internal/model-runtime/IPlacedCore";
export type { ISweepRoot } from "../internal/model-sweep/ISweepRoot";
export { compareSweepRoots } from "../internal/model-sweep/compareSweepRoots";
export { prepareBoxOverlaps } from "../internal/model-sweep/prepareBoxOverlaps";
export { sweepEnclosure } from "../internal/model-sweep/sweepEnclosure";
export { sweepFraction } from "../internal/model-sweep/sweepFraction";
export type { ISeparation } from "../internal/shape-separation/ISeparation";
export type { ISeparationCore } from "../internal/shape-separation/ISeparationCore";
export type { ISeparationGap } from "../internal/shape-separation/ISeparationGap";
export type { ISeparationHalfSpace } from "../internal/shape-separation/ISeparationHalfSpace";
export type { ISeparationSet } from "../internal/shape-separation/ISeparationSet";
export type { ISeparationWorkspace } from "../internal/shape-separation/ISeparationWorkspace";
export type { ISphereSeparationGrid } from "../internal/shape-separation/ISphereSeparationGrid";
export { assembleSeparationCore } from "../internal/shape-separation/assembleSeparationCore";
export { ballSeparation } from "../internal/shape-separation/ballSeparation";
export { boundSphereSeparation } from "../internal/shape-separation/boundSphereSeparation";
export { compareSeparationGaps } from "../internal/shape-separation/compareSeparationGaps";
export { compareSphereSeparations } from "../internal/shape-separation/compareSphereSeparations";
export { createSeparation } from "../internal/shape-separation/createSeparation";
export { createSeparationWorkspace } from "../internal/shape-separation/createSeparationWorkspace";
export { farthestCoreDistance } from "../internal/shape-separation/farthestCoreDistance";
export { prepareSeparationCore } from "../internal/shape-separation/prepareSeparationCore";
export { prepareSeparationHull } from "../internal/shape-separation/prepareSeparationHull";
export { prepareSeparationSet } from "../internal/shape-separation/prepareSeparationSet";
export { projectSphereCore } from "../internal/shape-separation/projectSphereCore";
export { rebaseSeparation } from "../internal/shape-separation/rebaseSeparation";
export { roundSeparationGrid } from "../internal/shape-separation/roundSeparationGrid";
export { separateCores } from "../internal/shape-separation/separateCores";
export { sphereSeparationGrid } from "../internal/shape-separation/sphereSeparationGrid";
