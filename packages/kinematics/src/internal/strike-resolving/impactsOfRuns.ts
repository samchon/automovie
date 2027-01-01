import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedEvent,
} from "@automovie/interface";

import type { ILooseRun } from "../loose-running/ILooseRun";

/**
 * List what met with a speed while things moved by themselves, as the motion tells it.
 *
 * A hold that lets go is no impact. It ends its relation, which the motion writes by itself. Things
 * that met without a statement about them have an empty address.
 */
export function impactsOfRuns(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
  runs: readonly Pick<ILooseRun, "events">[],
  links?: Map<Int32Array, readonly [number | null, number | null]>,
): readonly IAutoMovieStagedEvent[] {
  return runs.flatMap(({ events }) =>
    events.flatMap((
      { kind, second, statement, a, b, point, impulse, normal, speed },
    ): readonly IAutoMovieStagedEvent[] => {
      if (kind !== "impact") return [];
      const bodies = Int32Array.from(new Set([a.body, ...(b === null ? [] : [b.body])]));
      if (b !== null && bodies.length === 2 && (a.link !== null || b.link !== null))
        links?.set(bodies, [a.link, b.link]);
      return [{
        second, kind, point, impulse, normal, speed,
        statement: statements[statement]?.address ?? { path: [], passes: [] },
        bodies,
        // The writer of the motion knows the numbers of its relations.
        relation: -1,
      }];
    }),
  );
}
