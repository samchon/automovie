import type { AutoMovieEngineMotionBound } from "../../geometry/AutoMovieEngineMotionBound";

export interface IContinuousContactFixedPair {
  readonly a: number;
  readonly b: number;
  readonly geometry: AutoMovieEngineMotionBound.IImpactBinding | undefined;
}
