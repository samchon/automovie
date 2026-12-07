import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";

/** The depressed share and separate clearance between the fingertip and the moving key. */
export interface IAuthoredKeyStroke {
  keys: readonly AutoMovieEngineMotionKeyCurve.IKey[];
  depth(t: number): number;
  gap(t: number): number;
}
