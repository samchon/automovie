import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { IBarRow } from "./IBarRow";

/** The parts that a table of round or rectangular bars states. */
export function declareBars(
  rows: readonly IBarRow[],
): IAutoMovieModelElement[];
export function declareBars<D extends string>(
  rows: readonly IAutoMovieModelDeclaration.IBind<IBarRow, D>[],
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
export function declareBars<D extends string>(
  rows: readonly IAutoMovieModelDeclaration.IBind<IBarRow, D>[],
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[] {
  return rows.map(({ radius, section, from, to, round, ...part }) => ({
    ...part,
    shape: {
      type: "strut",
      ...(radius === undefined ? {} : { radius }),
      ...(section === undefined ? {} : { section }),
      from,
      to,
      ...(round === undefined ? {} : { round }),
    },
  }));
}
