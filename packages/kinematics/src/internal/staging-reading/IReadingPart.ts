import type { IReadingWhole } from "./IReadingWhole";

/** Which time of a relation an occurrence stands for, when exclusions cut the relation. */
export interface IReadingPart {
  /** What all parts of the relation have in common. */
  readonly whole: IReadingWhole;

  /** Place of the exclusion with whose end it begins, `null` for the begin of the relation. */
  readonly from: number | null;

  /** Place of the exclusion with whose begin it ends, `null` for the end of the relation. */
  readonly to: number | null;

  /** Whether the text alone tells that it does not end before it begins. */
  readonly ordered: boolean;

  /**
   * Whether it has no time and only holds the end of the relation, which an exclusion
   * covers.
   */
  readonly empty: boolean;
}
