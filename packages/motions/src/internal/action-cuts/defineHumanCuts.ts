import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

import { defineHumanCutRow } from "./defineHumanCutRow";

/** State an action's cuts, grouped by the action each leads into. */
export function defineHumanCuts(
  definition: IAutoMovieMotionHumanCut.ITable,
): IAutoMovieMotionHumanActionLaw["interrupts"] {
  const table: Partial<
    Record<
      AutoMovieMotionHumanActionKey | "any",
      IAutoMovieMotionHumanInterruptRow[]
    >
  > = {};
  for (const row of definition.rows)
    (table[row.target] ??= []).push(defineHumanCutRow(row));
  return table;
}
