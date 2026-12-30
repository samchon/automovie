import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
} from "@automovie/interface";

import { addBernsteinVector } from "./addBernsteinVector";

/** Differentiate the outer grid parameter using the supplied physical scale. */
export function differentiateBernsteinGrid(
  g: AutoMovieBernsteinGrid64,
  scale: number = 1,
): AutoMovieBernsteinGrid64 {
  const derivative: AutoMovieBernsteinGrid64 = [];
  const factor: number = (g.length - 1) * scale;
  for (let i: number = 1; i < g.length; ++i) {
    const row: AutoMovieBernsteinPolynomial64 = addBernsteinVector(g[i]!, g[i - 1]!, -1);
    for (const point of row) {
      point[0] *= factor;
      point[1] *= factor;
      point[2] *= factor;
    }
    derivative.push(row);
  }
  return derivative;
}
