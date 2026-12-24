/**
 * How far the parts of people, props and floors are apart, or overlap.
 *
 * @module
 */
import type { ISeparationSet } from "../internal/shape-separation/ISeparationSet";

export type { ISeparation } from "../internal/shape-separation/ISeparation";
export type { ISeparationCore } from "../internal/shape-separation/ISeparationCore";
export type { ISeparationHalfSpace } from "../internal/shape-separation/ISeparationHalfSpace";
export type { ISeparationSet } from "../internal/shape-separation/ISeparationSet";
export type { ISeparationWorkspace } from "../internal/shape-separation/ISeparationWorkspace";
export { assembleSeparationCore } from "../internal/shape-separation/assembleSeparationCore";
export { createSeparation } from "../internal/shape-separation/createSeparation";
export { createSeparationWorkspace } from "../internal/shape-separation/createSeparationWorkspace";
export { prepareSeparationCore } from "../internal/shape-separation/prepareSeparationCore";
export { prepareSeparationSet } from "../internal/shape-separation/prepareSeparationSet";
export { separateCores } from "../internal/shape-separation/separateCores";

export type ISeparationSetProps = ISeparationSet.IProps;
export type ISeparationBody = ISeparationSet.IBody;
export type ISeparationPart = ISeparationSet.IPart;
export type ISeparationPair = ISeparationSet.IPair;
