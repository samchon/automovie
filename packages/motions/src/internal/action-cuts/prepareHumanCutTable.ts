import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanCutWindowsOverlap } from "./humanCutWindowsOverlap";
import { prepareHumanCutRow } from "./prepareHumanCutRow";

/** Create the target table and refuse overlapping rows in authored order. */
export function prepareHumanCutTable(
  props: IAutoMovieMotionHumanCut.ITable,
): IAutoMovieMotionHumanActionLaw["interrupts"] {
  const rows: Partial<
    Record<
      AutoMovieMotionHumanActionKey | "any",
      IAutoMovieMotionHumanInterruptRow[]
    >
  > = Object.create(null);
  props.rows.forEach((cut: IAutoMovieMotionHumanCut.IRow, i: number): void => {
    const read: IAutoMovieMotionHumanInterruptRow = prepareHumanCutRow(cut);
    const earlier: IAutoMovieMotionHumanInterruptRow[] =
      rows[cut.target] ?? [];
    if (
      earlier.some((other: IAutoMovieMotionHumanInterruptRow): boolean =>
        humanCutWindowsOverlap(other.window, read.window),
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "cut",
        axis: `rows[${i}]`,
        value: cut.target,
        reason: `two rows cut into ${cut.target} over overlapping windows`,
        fix: "give the target one row per window, or windows that do not overlap",
      });
    earlier.push(read);
    rows[cut.target] = earlier;
  });
  return rows;
}
