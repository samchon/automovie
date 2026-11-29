import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * A law's declared cuts: which actions it may be cut into, in which windows,
 * entering where, and blended how. The vocabulary blends a change of action
 * by inertialization (Bollo 2018); an undeclared cut is refused when the
 * performance is built.
 */
export namespace AutoMovieMotionHumanCut {
  /**
   * One declared cut as the vocabulary reads it.
   *
   * @param props The target action and the row.
   * @returns The interrupt row.
   */
  export function row(
    props: IAutoMovieMotionHumanCut.IRow,
  ): IAutoMovieMotionHumanInterruptRow {
    return pendingAuthoringMember("AutoMovieMotionHumanCut.row", "L26", [props]);
  }

  /**
   * A law's whole cut table from rows.
   *
   * Refuses with `cut` (axis `rows[i]`) for two rows on one target over
   * overlapping windows.
   *
   * @param props The rows.
   * @returns The table, for `IAutoMovieMotionHumanAuthoring.ILaw.interrupts`.
   */
  export function table(
    props: IAutoMovieMotionHumanCut.ITable,
  ): IAutoMovieMotionHumanActionLaw["interrupts"] {
    return pendingAuthoringMember("AutoMovieMotionHumanCut.table", "L26", [props]);
  }
}
