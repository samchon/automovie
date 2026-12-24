import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IArchetypeCase } from "../IArchetypeCase";

/**
 * One refused case per row: the changed inputs and the reason the model states,
 * with the statement that gives it where several can.
 *
 * @param create Builds the family's own reference with the change laid over it.
 */
export function refusalCases<Change>(
  create: (change: Change) => IAutoMovieModelDeclaration,
  rows: Readonly<
    Record<string, readonly [change: Change, reason: string | IArchetypeCase.IRefusal]>
  >,
): Record<string, IArchetypeCase> {
  return Object.fromEntries(
    Object.entries(rows).map(([name, [change, refused]]): [string, IArchetypeCase] => [
      name,
      { create: () => create(change), refused },
    ]),
  );
}
