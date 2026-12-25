import type { IAutoMovieStagingBody } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";

/** Who reads the names and the numbers that a body states: a reader outside every group. */
export function bodyReader(
  { top }: Pick<IReading, "top">,
  { id, location }: IAutoMovieStagingBody,
  index: number,
): IReadingEntry {
  return {
    node: { type: "group", id, location, statements: [] },
    segments: ["bodies", index],
    address: { path: [id], passes: [] },
    scope: top,
    phase: 0,
    symmetries: [],
    number: -1,
    moment: -1,
    inside: [],
    open: false,
    cycle: null,
  };
}
