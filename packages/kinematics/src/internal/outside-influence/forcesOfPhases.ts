import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ITimed } from "../leg-solving/ITimed";
import type { IOutside } from "./IOutside";
import { forcesDuring } from "./forcesDuring";

/**
 * Hand the forces from outside to the check of a movement, one entry for each phase and body.
 *
 * A body that was measured has an entry also where nothing pushes it, because the check would else take
 * its force as unknown.
 */
export function forcesOfPhases(
  { schedule: { phases } }: Pick<ITimed, "schedule">,
  outside: IOutside,
): readonly AutoMovieKinematicsBaseChecking.IForces[] {
  const loaded: readonly number[] = outside.loads.flatMap(({ forces }) =>
    forces.map(({ body }) => body),
  );
  const bodies: readonly number[] = [...new Set([...outside.bodies, ...loaded])].sort(
    (a, b) => a - b,
  );
  return phases.flatMap(
    ({ interval }, phase): readonly AutoMovieKinematicsBaseChecking.IForces[] =>
      interval.start < interval.end
        ? bodies.flatMap((body) => {
            const applied = forcesDuring(outside, [body], interval);
            return applied.length === 0 && !outside.bodies.includes(body)
              ? []
              : [{ phase, bodies: Int32Array.of(body), applied }];
          })
        : [],
  );
}
