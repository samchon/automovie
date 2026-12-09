import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Inputs for geodesic mesh-graph harmonic skin-weight smoothing. */
export interface ISmoothHumanSkinWeightsInput {
  vertexCount: number;
  positions: readonly number[];
  indices: readonly number[];
  coordinates: readonly number[];
  owners: readonly string[];
  jointCount: number;
  boneIndices: number[];
  weights: number[];
  mouthOriginMetres: AutoMovieVector3Tuple;
  jawOriginMetres: AutoMovieVector3Tuple;
  pelvisOriginMetres: AutoMovieVector3Tuple;
  neckSpan: number;
  /** Target geodesic smoothing sigma in metres (auto-adapts iterations to edge length). */
  targetSigmaMetres?: number;
}
