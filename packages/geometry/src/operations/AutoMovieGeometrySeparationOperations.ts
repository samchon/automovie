import type { ISeparation as internalISeparation } from "../internal/shape-separation/ISeparation";
import type { ISeparationHalfSpace as internalISeparationHalfSpace } from "../internal/shape-separation/ISeparationHalfSpace";
import type { ISeparationSet as internalISeparationSet } from "../internal/shape-separation/ISeparationSet";
import { createSeparation as internalCreateSeparation } from "../internal/shape-separation/createSeparation";
import { prepareSeparationSet as internalPrepareSeparationSet } from "../internal/shape-separation/prepareSeparationSet";

/** How far the parts of people, props and floors are apart, or overlap. */
export namespace AutoMovieGeometrySeparationOperations {
  export type ISeparation = internalISeparation;
  export type ISeparationHalfSpace = internalISeparationHalfSpace;
  export type ISeparationSet = internalISeparationSet;
  export type ISeparationSetProps = internalISeparationSet.IProps;
  export type ISeparationBody = internalISeparationSet.IBody;
  export type ISeparationPart = internalISeparationSet.IPart;
  export type ISeparationPair = internalISeparationSet.IPair;
  /** Create a record for separation reads to fill. */
  export const createSeparation = internalCreateSeparation;
  /**
   * Prepare a fixed list of pairs of parts. Each read gives the signed
   * separation, its direction and the two points whose velocities change it.
   */
  export const prepareSeparationSet = internalPrepareSeparationSet;
}
