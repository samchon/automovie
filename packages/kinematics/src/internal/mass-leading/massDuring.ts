import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedMass,
} from "@automovie/interface";

import { partAt } from "../piece-joining/partAt";

/**
 * Prepare the timeline of the common mass that a body follows.
 * A gap has no record. At either outer end the one record counts on both sides.
 *
 * @param masses Records in order of time.
 * @param body Number of the body whose root follows the mass.
 */
export function massDuring(
  masses: readonly IAutoMovieResolvedMass[],
  body: number,
): (
  second: number,
  side: AutoMovieCompilerSide,
) => IAutoMovieResolvedMass | null {
  const own: readonly IAutoMovieResolvedMass[] = masses.filter(({ bodies }) =>
    bodies.includes(body),
  );
  return (second, side) => partAt(own, second, side);
}
