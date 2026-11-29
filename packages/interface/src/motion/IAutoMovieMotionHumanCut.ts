import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanInterruptRow } from "./IAutoMovieMotionHumanInterruptRow";

/** Contracts of a law's declared cuts (`AutoMovieMotionHumanCut`). */
export namespace IAutoMovieMotionHumanCut {
  /**
   * One declared cut: the action it leads into (or `any`), and the interrupt
   * row the vocabulary reads (legal window, transition kind, target entry,
   * what is kept, blend).
   */
  export interface IRow extends IAutoMovieMotionHumanInterruptRow {
    /** The action the cut leads into, or `any` for every action. */
    target: AutoMovieMotionHumanActionKey | "any";
  }

  /** A law's whole cut table, from rows. */
  export interface ITable {
    /** The rows; at most one per target and overlapping window. */
    rows: readonly IRow[];
  }
}
