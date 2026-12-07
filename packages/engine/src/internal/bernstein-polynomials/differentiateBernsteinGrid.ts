import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
} from "@automovie/interface";

import { addBernsteinVector } from "./addBernsteinVector";
import { scaleBernsteinVector } from "./scaleBernsteinVector";

/** Differentiate the outer grid parameter using the supplied physical scale. */
export function differentiateBernsteinGrid(
  g: AutoMovieBernsteinGrid64,
  scale: number = 1,
): AutoMovieBernsteinGrid64 {
  return g
    .slice(1)
    .map(
      (
        p: AutoMovieBernsteinPolynomial64,
        i: number,
      ): AutoMovieBernsteinPolynomial64 =>
        scaleBernsteinVector(
          addBernsteinVector(p, g[i]!, -1),
          (g.length - 1) * scale,
        ),
    );
}
