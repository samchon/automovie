import { AutoMovieEngineGravity } from "@automovie/engine";

import { AutoMovieArchetypeRefusal } from "../AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrack } from "../AutoMovieArchetypeTrack";

/*
 * Admit one pendulum's physical figures and compute its angular frequency.
 * Parameter archetype: The consumer's refusal name.
 * Parameter body: Positive mass, gravity lever and axis moment, and neutral
 * travel.
 * Returns: A finite positive angular frequency, radians per second.
 * For invalid physical inputs or an
 * unrepresentable frequency.
 */
export function ArchetypePendulumFrequency(
  archetype: string,
  body: AutoMovieArchetypeTrack.IPendulum,
): number {
  for (const axis of ["mass", "moment", "arm"] as const)
    if (body[axis] <= 0)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: `pendulum.${axis}`,
        value: body[axis],
        feasible: null,
        reason: "a pendulum needs positive mass, moment and gravity lever",
        fix: "give the physical pendulum's positive SI figures",
      });
  const weight: number = body.mass * AutoMovieEngineGravity.STANDARD;
  const numerator: number = weight * body.arm;
  const squared: number = numerator / body.moment;
  // The square can overflow even when the frequency itself is representable.
  const omega: number =
    weight >= 2 ** -1022 &&
    numerator >= 2 ** -1022 &&
    squared >= 2 ** -1022 &&
    Math.abs(squared) !== Infinity
      ? Math.sqrt(squared)
      : Math.exp(
          (Math.log(body.mass) +
            Math.log(AutoMovieEngineGravity.STANDARD) +
            Math.log(body.arm) -
            Math.log(body.moment)) /
            2,
        );
  if (omega <= 0 || Math.abs(omega) === Infinity)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: "pendulum",
      value: omega,
      feasible: null,
      reason: "the pendulum's frequency is not representable and positive",
      fix: "use physical figures with a representable angular frequency",
    });
  return omega;
}
