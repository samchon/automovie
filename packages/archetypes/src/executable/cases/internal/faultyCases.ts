import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IArchetypeCase } from "../IArchetypeCase";

/**
 * One faulty case per row: the changed inputs and the reason the drawn model
 * states, with the statement that gives it where several can.
 *
 * @param create Builds the family's own reference with the change laid over it.
 */
export function faultyCases<Change>(
  create: (change: Change) => IAutoMovieModelDeclaration,
  rows: Readonly<
    Record<string, readonly [change: Change, reason: string | IArchetypeCase.IFault]>
  >,
): Record<string, IArchetypeCase> {
  return Object.fromEntries(
    Object.entries(rows).map(([name, [change, faults]]): [string, IArchetypeCase] => [
      name,
      { create: () => create(change), faults },
    ]),
  );
}
