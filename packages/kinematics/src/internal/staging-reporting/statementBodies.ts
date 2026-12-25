import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { frameParts } from "../motion-measuring/frameParts";

/** Numbers of all bodies that a statement names, each once and rising. */
export function statementBodies(
  { bodies, coordinates, frames, sets }: IAutoMovieResolvedStatement,
): readonly number[] {
  const named: readonly number[] = [
    ...bodies,
    ...coordinates.map(({ body }) => body),
    ...sets.flatMap(({ parts }) => parts.map(({ body }) => body)),
    ...frames.flatMap(frameParts).flatMap((part) => (part.type === "derived" ? [...part.bodies] : [part.body])),
  ];
  return [...new Set(named.filter((body) => body >= 0))].sort((a, b) => a - b);
}
