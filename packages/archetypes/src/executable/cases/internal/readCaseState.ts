import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IArchetypeCase } from "../IArchetypeCase";

function resolveJointId(
  reader: Pick<IAutoMovieModelReader, "joints">,
  id: string,
): string {
  if (reader.joints.some((entry) => entry.id === id)) return id;
  const suffix = reader.joints.filter(
    (entry) => entry.id.endsWith(`:${id}`) || entry.id.endsWith(`/${id}`),
  );
  return suffix.length === 1 ? suffix[0]!.id : id;
}

/** The coordinates of each joint that a case poses, on its compiled model. */
export function readCaseState(
  { state = {} }: Pick<IArchetypeCase, "state">,
  reader: Pick<IAutoMovieModelReader, "joints">,
): Record<string, readonly number[]> {
  return Object.fromEntries(
    Object.entries(typeof state === "function" ? state(reader) : state).map(
      ([id, value]: [string, number | readonly number[]]) => [
        resolveJointId(reader, id),
        typeof value === "number" ? [value] : value,
      ],
    ),
  );
}
