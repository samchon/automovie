import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { add } from "./add";
import { cross } from "./cross";
import { dot } from "./dot";
import { scale } from "./scale";

// Rodrigues' rotation formula, a cos θ + (k × a) sin θ + k (k · a)(1 − cos θ).
export function rotate(
  a: Readonly<AutoMovieVector3Tuple>,
  axis: Readonly<AutoMovieVector3Tuple>,
  angle: number,
): AutoMovieVector3Tuple {
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  return add(
    add(scale(a, c), scale(cross(axis, a), s)),
    scale(axis, dot(axis, a) * (1 - c)),
  );
}
