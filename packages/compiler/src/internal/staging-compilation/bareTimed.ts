import type { IAutoMovieResolvedMoment } from "@automovie/interface";

import type { ITimed } from "./ITimed";
import { addressKey } from "./addressKey";

/**
 * A staging at its seconds without what its touches have added to it.
 *
 * They belong to the movement in which they were found. Another movement of the same staging has touches
 * of its own. Everything that was added stands behind what is declared, so nothing gets another number.
 */
export function bareTimed(timed: ITimed): ITimed {
  const { staging, schedule, touches = [] } = timed;
  const relations: readonly number[] = touches.flatMap(
    ({ relation }) => (relation === -1 ? [] : [relation]),
  );
  if (relations.length === 0) return { ...timed, touches: [] };
  const added: ReadonlySet<string> = new Set(
    relations.map((relation) =>
      addressKey(staging.statements[relation]!.address),
    ),
  );
  const first: number = staging.moments.findIndex(
    ({ statement }: IAutoMovieResolvedMoment) =>
      added.has(addressKey(statement)),
  );
  const count: number = first === -1 ? staging.moments.length : first;
  return {
    ...timed,
    staging: {
      ...staging,
      statements: staging.statements.slice(0, Math.min(...relations)),
      moments: staging.moments.slice(0, count),
    },
    schedule: { ...schedule, seconds: schedule.seconds.slice(0, count) },
    touches: [],
  };
}
