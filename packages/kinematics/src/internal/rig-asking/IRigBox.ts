import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";
import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import type { IRelationCoordinates } from "./IRelationCoordinates";

/** The values over which a relation is proven, each in the unit of its coordinate. */
export interface IRigBox {
  readonly rig: IAutoMovieResolvedRig;
  readonly coordinates: IRelationCoordinates;
  /** The coordinate of each parameter. */
  readonly parameters: readonly number[];
  readonly domain: readonly AutoMoviePhysicsClearanceProof.IRange[];
  /** The range that each coordinate of the rig keeps, narrowed by the request. */
  readonly ranges: readonly IAutoMovieRigRange[];
  /** The value of each coordinate that is no parameter and follows none. */
  readonly still: Float64Array;
  /** For each rule and each of its leaders the size of the steepest slope anywhere in the box. */
  readonly steepest: readonly (readonly number[])[];
}
