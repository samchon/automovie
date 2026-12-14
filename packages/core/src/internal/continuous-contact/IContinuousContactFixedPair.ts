import type { AutoMovieCoreMotionBound } from "../../geometry/AutoMovieCoreMotionBound";

export interface IContinuousContactFixedPair {
  readonly a: number;
  readonly b: number;
  readonly geometry: AutoMovieCoreMotionBound.IImpactBinding | undefined;
}
