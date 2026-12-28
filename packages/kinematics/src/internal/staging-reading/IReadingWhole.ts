import type { IReadingEntry } from "./IReadingEntry";
import type { IWholeStatement } from "./IWholeStatement";

/** One relation that its exclusions cut into parts. */
export interface IReadingWhole {
  /** Its parts in the order of time. The first one is the occurrence that names find. */
  readonly entries: readonly IReadingEntry[];

  /** The relation before it was cut, `null` with a fault. Absent until the first part is read. */
  read?: IWholeStatement | null;
}
