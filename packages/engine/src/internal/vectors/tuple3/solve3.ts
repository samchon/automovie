import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { cross } from "./cross";
import { dot } from "./dot";
import { norm } from "./norm";

// Cramer's rule on the columns c0, c1, c2.
export function solve3(
  c0: Readonly<AutoMovieVector3Tuple>,
  c1: Readonly<AutoMovieVector3Tuple>,
  c2: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple | null {
  const det: number = dot(c0, cross(c1, c2));
  const size: number = norm(c0) * norm(c1) * norm(c2);
  if (Math.abs(det) <= 1e-14 * size) return null;
  return [
    dot(b, cross(c1, c2)) / det,
    dot(c0, cross(b, c2)) / det,
    dot(c0, cross(c1, b)) / det,
  ];
}
