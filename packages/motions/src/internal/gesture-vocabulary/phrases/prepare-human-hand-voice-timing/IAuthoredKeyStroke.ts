import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";

/** The depressed share and separate clearance between the fingertip and the moving key. */
export interface IAuthoredKeyStroke {
  keys: readonly AutoMovieCoreMotionKeyCurve.IKey[];
  depth(t: number): number;
  gap(t: number): number;
}
