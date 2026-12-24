import type {
  IAutoMovieResolvedStaging,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

import type { IOpenSet } from "./IOpenSet";
import { coordinateFreedom } from "./coordinateFreedom";

/**
 * Seconds in which the slowest open coordinate could cross its whole range from rest to
 * rest, or infinity when none of them has a range and a limit.
 *
 * A cubic that begins and ends at rest has a greatest rate of 1.5 times its way over its
 * time and a greatest acceleration of 6 times its way over the square of its time.
 *
 * No correction is longer than a range, so nobody begins to correct long before it is
 * needed, and no solve has to tell how large the correction will be.
 *
 * @param roots Number of the root of each body.
 */
export function crossingSeconds(
  { bodies }: IAutoMovieResolvedStaging,
  roots: Int32Array,
  { unknowns }: IOpenSet,
): number {
  let longest: number = 0;
  for (const [body, { rig }] of bodies.entries())
    for (const [number, { least, most, of, link }] of rig.coordinates.entries()) {
      const range: number = most - least;
      if (range === Infinity || !unknowns.has(roots[body]! + 1 + number))
        continue;
      const freedom: IAutoMovieRigFreedom | null = coordinateFreedom(
        rig,
        number,
      );
      const speed: number | undefined = freedom?.speed ??
        (link < 0 ? rig.rig.channels?.find((
        { id },
      ): boolean => id === of)?.speed : undefined);
      if (speed !== undefined)
        longest = Math.max(longest, (1.5 * range) / speed);
      if (freedom?.acceleration !== undefined)
        longest =
          Math.max(longest, Math.sqrt((6 * range) / freedom.acceleration));
    }
  return longest > 0 ? longest : Infinity;
}
