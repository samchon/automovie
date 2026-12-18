import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";

/** Create every listed producer kind with a common prefix in its capture name. */
export function archetypeCaptureKinds<Kind extends string>(
  prefix: string,
  list: readonly Kind[],
  create: (kind: Kind) => AutoMovieArchetype,
): Record<string, AutoMovieArchetype> {
  return Object.fromEntries(
    list.map((kind: Kind): [string, AutoMovieArchetype] => [
      `${prefix}-${kind}`,
      create(kind),
    ]),
  );
}
