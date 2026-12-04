import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { orthogonal } from "./orthogonal";
import { scale } from "./scale";
import { dot } from "./dot";
import { norm } from "./norm";
import { unit } from "./unit";
import { cross } from "./cross";

export function carry(
  u: AutoMovieVector3Tuple,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const a: AutoMovieVector3Tuple = unit(from);
  const b: AutoMovieVector3Tuple = unit(to);
  const k: AutoMovieVector3Tuple = cross(a, b);
  const c: number = dot(a, b);
  const s: number = norm(k);
  if (s < 1e-12) return orthogonal(u, b);
  // Rodrigues' rotation by the angle between the normals about k / |k|.
  const axis: AutoMovieVector3Tuple = scale(k, 1 / s);
  const turned: AutoMovieVector3Tuple = add(
    add(scale(u, c), scale(cross(axis, u), s)),
    scale(axis, dot(axis, u) * (1 - c)),
  );
  return orthogonal(turned, b);
}

function add(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
