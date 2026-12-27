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
  const loads = outside.loads.flatMap(({ forces }) => forces);
  const measured = new Set(outside.bodies);
  const known = new Set([...measured, ...loads.map(({ body }) => body)]);
  const acting = phases.map(() => new Map<number, IOutside.IForce[]>());
  // The phases are in time order. Visit only those a force can reach,
  // keeping declaration order even for forces that start out of order.
  for (const one of [...outside.influences.forces, ...loads]) {
    const { body, force: { times } } = one;
    if (!known.has(body)) continue;
    const start: number = times[0]!;
    const end: number = times.at(-1)!;
    if (start >= end) continue;
    let low = 0;
    let high = phases.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (phases[middle]!.interval.end <= start) low = middle + 1;
      else high = middle;
    }
    for (let i = low; i < phases.length; ++i) {
      const { interval } = phases[i]!;
      if (interval.start >= end) break;
      if (interval.start >= interval.end) continue;
      const list = acting[i]!.get(body) ?? [];
      list.push(one);
      acting[i]!.set(body, list);
    }
  }

  return phases.flatMap(({ interval }, phase) => {
    if (interval.start >= interval.end) return [];
    const active = acting[phase]!;
    const bodies = [...new Set([...measured, ...active.keys()])].sort(
      (a, b) => a - b,
    );
    return bodies.map((body) => {
      const forces = active.get(body);
      const applied = forces
        ? forcesDuring(
            { bodies: [body], loads: [], influences: { forces, pushes: [] } },
            [body],
            interval,
          )
        : [];
      return { phase, bodies: Int32Array.of(body), applied };
    });
  });
}
