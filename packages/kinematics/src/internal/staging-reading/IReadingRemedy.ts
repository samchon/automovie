import type { ReadingPath } from "./ReadingPath";

/** What is changed in a declaration so that the rest of it can be read. */
export interface IReadingRemedy {
  /** The place in the text that is read. */
  readonly at: ReadingPath;

  /** What is read there instead. Absent, the field or the entry of a list is left out. */
  readonly to?: unknown;
}
