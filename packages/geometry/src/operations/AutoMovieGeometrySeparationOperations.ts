/**
 * How far the parts of people, props and floors are apart, or overlap.
 *
 * @module
 */
export type { ISeparation } from "../internal/shape-separation/ISeparation";
export type { ISeparationCore } from "../internal/shape-separation/ISeparationCore";
export type { ISeparationHalfSpace } from "../internal/shape-separation/ISeparationHalfSpace";
export type { ISeparationSet } from "../internal/shape-separation/ISeparationSet";
export type { ISeparationWorkspace } from "../internal/shape-separation/ISeparationWorkspace";
export { assembleSeparationCore } from "../internal/shape-separation/assembleSeparationCore";
export { ballSeparation } from "../internal/shape-separation/ballSeparation";
export { boundSphereSeparation } from "../internal/shape-separation/boundSphereSeparation";
export { compareSphereSeparations } from "../internal/shape-separation/compareSphereSeparations";
export { createSeparation } from "../internal/shape-separation/createSeparation";
export { createSeparationWorkspace } from "../internal/shape-separation/createSeparationWorkspace";
export { prepareSeparationCore } from "../internal/shape-separation/prepareSeparationCore";
export { prepareSeparationHull } from "../internal/shape-separation/prepareSeparationHull";
export { prepareSeparationSet } from "../internal/shape-separation/prepareSeparationSet";
export { separateCores } from "../internal/shape-separation/separateCores";
