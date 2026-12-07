import type { QuadraticData } from "./QuadraticData";
import { type IAutoMovieQuadraticState } from "@automovie/interface";

/** Allocate a zero search direction for a program's sizes. */
export function createQuadraticDirection({ n, m }: QuadraticData): IAutoMovieQuadraticState {
  return {
    x: new Float64Array(n),
    s: new Float64Array(m),
    z: new Float64Array(m),
    tau: 0,
    kappa: 0,
  };
}
