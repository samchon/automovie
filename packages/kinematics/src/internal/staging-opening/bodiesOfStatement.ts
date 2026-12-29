import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";

/**
 * Numbers of the bodies whose movement decides what a statement measures, each once and rising.
 *
 * What it reads of another statement by name, such as the force of a relation, is read from the
 * bodies of that one.
 */
export function bodiesOfStatement(
  statements: readonly IAutoMovieResolvedStatement[],
  asked: IAutoMovieResolvedStatement,
): readonly number[] {
  const bodies: Set<number> = new Set();
  for (let i = -1; i < asked.statements.length; ++i) {
    const { frames, coordinates, sets, bodies: named } = i < 0 ? asked : statements[asked.statements[i]!]!;
    for (const frame of frames)
      for (const body of bodiesOfFrame(frame)) bodies.add(body);
    coordinates.forEach(({ body }) => bodies.add(body));
    sets.forEach(({ parts }) => parts.forEach(({ body }) => bodies.add(body)));
    named.forEach((body) => bodies.add(body));
  }
  return Array.from(bodies).sort((a, b) => a - b);
}
