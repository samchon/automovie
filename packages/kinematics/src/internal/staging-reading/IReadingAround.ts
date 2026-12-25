import type { IReadingEntry } from "./IReadingEntry";

/** What a statement takes from the group, the cycle or the choice around it. */
export interface IReadingAround extends Pick<
  IReadingEntry,
  "address" | "phase" | "symmetries" | "scope"
> {}
