import type { ReadingPath } from "./ReadingPath";

/** What is changed in a declaration so that the rest of it can be read. */
export interface IReadingRemedy {
  /** The place in the text that is read. */
  readonly at: ReadingPath;

  /**
   * What is read there instead. Absent, the field or the entry of a list is left out. A number
   * beyond the end of a list adds an entry.
   */
  readonly to?: unknown;

  /** What to say of it. Absent, it follows from the change. */
  readonly note?: string;
}
