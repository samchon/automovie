import type { IAutoMovieModelElement } from "@automovie/interface";

import type { IBarRow } from "./IBarRow";

/** The parts that a table of round bars states. */
export function declareBars(
  rows: readonly IBarRow[],
): IAutoMovieModelElement[] {
  return rows.map(({ radius, from, to, round, ...part }) => ({
    ...part,
    shape: {
      type: "strut",
      radius,
      from,
      to,
      ...(round === undefined ? {} : { round }),
    },
  }));
}
