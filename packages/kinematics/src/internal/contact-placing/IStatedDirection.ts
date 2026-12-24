import type { RelationDirection } from "./RelationDirection";

/** What a relation states for one direction, as one value for its whole time. */
export interface IStatedDirection {
  /** The variant. */
  readonly type: RelationDirection["type"];

  /** Number of the moment that it names, -1 for none. */
  readonly moment: number;

  /** Least value that is allowed at every second, or `null` for no limit. That of a held one is its value. */
  readonly least: number | null;

  /** Greatest one, or `null` for no limit. */
  readonly most: number | null;
}
