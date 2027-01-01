import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IArchetypeCase } from "../IArchetypeCase";

/** The coordinates of each joint that a case poses, on its compiled model. */
export function readCaseState(
  { state = {} }: Pick<IArchetypeCase, "state">,
  reader: Pick<IAutoMovieModelReader, "joints">,
): Record<string, readonly number[]> {
  return Object.fromEntries(
    Object.entries(typeof state === "function" ? state(reader) : state).map(
      ([id, value]: [string, number | readonly number[]]) => [
        id,
        typeof value === "number" ? [value] : value,
      ],
    ),
  );
}
