import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";

/**
 * Numbers of the bodies that a question about one pose reads, rising.
 *
 * @param statements The statements that the question holds.
 */
export function bodiesOfPose(
  { part, masses, solids }: Pick<AutoMovieKinematicsPoseSolve.IProps, "part" | "masses" | "solids">,
  statements: readonly IAutoMovieResolvedStatement[],
): readonly number[] {
  const bodies: Set<number> = new Set(part.unknowns.map(({ body }) => body));
  for (const mass of masses)
    for (const body of mass.bodies) bodies.add(body);
  solids?.first.forEach((first, body) => {
    if (first !== -1) bodies.add(body);
  });
  for (const one of statements) {
    for (const body of one.frames.flatMap(bodiesOfFrame)) bodies.add(body);
    for (const body of one.bodies) bodies.add(body);
    for (const { body } of one.coordinates) bodies.add(body);
    for (const { parts } of one.sets)
      for (const { body } of parts) bodies.add(body);
  }
  return [...bodies].filter((body) => body >= 0).sort((a, b) => a - b);
}
