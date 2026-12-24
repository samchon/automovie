import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ContactEdges } from "./ContactEdges";

/** The edges of a box from its size along each axis, longest first. */
export function boxEdges({ x, y, z }: IAutoMovieVector3): ContactEdges {
  const [length, width, shortest] = [x, y, z].sort((a, b): number => b - a);
  return [length!, width!, shortest!];
}
