import type { IReadingCycle } from "./IReadingCycle";
import type { IReadingEntry } from "./IReadingEntry";

/** Where ids are looked up: the staging, a group, one pass of a cycle or a taken group. */
export interface IReadingScope {
  /** The scope around it, or `null` for the staging. */
  readonly parent: IReadingScope | null;

  /** The group, the cycle or the choice that it belongs to, or `null` for the staging. */
  readonly holder: IReadingEntry | null;

  /** The label by which alone what stands inside finds its ids, or `null` for plain names. */
  readonly label: string | null;

  /** What it declares, by id. */
  readonly entries: Map<string, IReadingEntry>;

  /** Immediate child names and their declaring cycles in text order, built on first use. */
  children?: ReadonlyMap<string, readonly IReadingEntry[]>;

  /** Sole participating body of this group, or an empty set when it has no unique body. */
  numberBodies?: ReadonlySet<string>;

  /** The cycle whose pass it is, or `null`. */
  readonly cycle: IReadingCycle | null;

  /**
   * Number of that pass, 0 without a cycle. Beside the passes it is the one whose places count:
   * the first one before them and the last one after them.
   */
  readonly pass: number;

  /** Whether it is the time before the first or after the last pass. Absent for all else. */
  readonly beside?: "before" | "after";
}
