import type { ISeparation as internalISeparation } from "../internal/shape-separation/ISeparation";
import type { ISeparationCore as internalISeparationCore } from "../internal/shape-separation/ISeparationCore";
import type { ISeparationHalfSpace as internalISeparationHalfSpace } from "../internal/shape-separation/ISeparationHalfSpace";
import type { ISeparationSet as internalISeparationSet } from "../internal/shape-separation/ISeparationSet";
import type { ISeparationWorkspace as internalISeparationWorkspace } from "../internal/shape-separation/ISeparationWorkspace";
import { assembleSeparationCore as internalAssembleSeparationCore } from "../internal/shape-separation/assembleSeparationCore";
import { createSeparation as internalCreateSeparation } from "../internal/shape-separation/createSeparation";
import { createSeparationWorkspace as internalCreateSeparationWorkspace } from "../internal/shape-separation/createSeparationWorkspace";
import { prepareSeparationCore as internalPrepareSeparationCore } from "../internal/shape-separation/prepareSeparationCore";
import { prepareSeparationSet as internalPrepareSeparationSet } from "../internal/shape-separation/prepareSeparationSet";
import { separateCores as internalSeparateCores } from "../internal/shape-separation/separateCores";

/** How far the parts of people, props and floors are apart, or overlap. */
export namespace AutoMovieGeometrySeparationOperations {
  export type ISeparation = internalISeparation;
  export type ISeparationCore = internalISeparationCore;
  export type ISeparationHalfSpace = internalISeparationHalfSpace;
  export type ISeparationSet = internalISeparationSet;
  export type ISeparationSetProps = internalISeparationSet.IProps;
  export type ISeparationBody = internalISeparationSet.IBody;
  export type ISeparationPart = internalISeparationSet.IPart;
  export type ISeparationPair = internalISeparationSet.IPair;
  export type ISeparationWorkspace = internalISeparationWorkspace;
  export const assembleSeparationCore = internalAssembleSeparationCore;
  /** Create a record for separation reads to fill. */
  export const createSeparation = internalCreateSeparation;
  export const createSeparationWorkspace = internalCreateSeparationWorkspace;
  export const prepareSeparationCore = internalPrepareSeparationCore;
  /**
   * Prepare a fixed list of pairs of parts. Each read gives the signed
   * separation, its direction and the two points whose velocities change it.
   */
  export const prepareSeparationSet = internalPrepareSeparationSet;
  export const separateCores = internalSeparateCores;
}
