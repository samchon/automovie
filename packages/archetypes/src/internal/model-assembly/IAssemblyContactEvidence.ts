import type {
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One canonical signed measurement independent of the declared relation. */
export interface IAssemblyContactEvidence {
  readonly contact: IAutoMoviePhysicalShapePairContact;
  readonly features: readonly [IAutoMovieVector3[], IAutoMovieVector3[]];
  /** Greatest separating axis gap of the two boxes in model metres. */
  readonly gap: number;
  /** Sum of the coordinate resolutions of the two placed bounds, metres. */
  readonly resolution: number;
}
