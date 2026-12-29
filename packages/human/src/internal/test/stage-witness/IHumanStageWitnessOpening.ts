import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Independent physical witness for a requested opening, cavity or ordered rim. */
export interface IHumanStageWitnessOpening {
  readonly feature: string;
  readonly side: "left" | "right" | "midline";
  /** Entrance center of the opening in metres. */
  readonly center: AutoMovieVector3Tuple;
  /** Unit axis pointing into the opening cavity. */
  readonly axis: AutoMovieVector3Tuple;
  /** Maximum radial distance from `axis` that belongs to the opening passage, in metres. */
  readonly radius: number;
  /** Minimum physical depth along `axis` that retained surface points must reach, in metres. */
  readonly minDepth: number;
  /** Minimum number of physical vertices or triangle centroids expected inside the recessed cavity. */
  readonly minInteriorSamples?: number;
  /** Optional ordered cyclic rim points in metres to verify rim order and location. */
  readonly orderedRim?: readonly AutoMovieVector3Tuple[];
  /** Maximum allowed distance from each expected rim point to the mesh surface, in metres. */
  readonly rimTolerance?: number;
}
