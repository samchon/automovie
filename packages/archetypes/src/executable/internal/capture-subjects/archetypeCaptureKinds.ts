import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Create every listed producer kind with a common prefix in its capture name. */
export function archetypeCaptureKinds<Kind extends string>(
  prefix: string,
  list: readonly Kind[],
  create: (kind: Kind) => IAutoMovieModelDeclaration,
): Record<string, IAutoMovieModelDeclaration> {
  return Object.fromEntries(
    list.map((kind: Kind): [string, IAutoMovieModelDeclaration] => [
      `${prefix}-${kind}`,
      create(kind),
    ]),
  );
}
