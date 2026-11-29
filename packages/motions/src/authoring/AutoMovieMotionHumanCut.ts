import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * Declares where a law's action may be cut into another: the legal window in
 * the source, how the change runs, where the target is entered and what it
 * keeps. The vocabulary blends a change of action by inertialization (Bollo
 * 2018), redirects a movement of the same family by superposing a new
 * minimum-jerk unit (Flash and Henis 1991), or continues a cycle on its
 * matching foot event; a cut the table does not declare is refused when the
 * performance is built.
 *
 * Use `row` for each declared cut and `table` to collect a law's rows into
 * its `interrupts` (`IAutoMovieMotionHumanAuthoring.ILaw`). A row names its
 * window by shares of the source in [0, 1] or by the source's event names
 * (the phases' instants, such as `release`), and its entry by a share or a
 * target event name. Variation: none; a cut is a declaration.
 */
export namespace AutoMovieMotionHumanCut {
  /**
   * One declared cut, as the vocabulary reads it.
   *
   * @param props The target action and the row: its window, kind, entry,
   *   what it keeps and the blend (0.2 s for an inertialized cut when
   *   absent).
   * @returns The interrupt row, without the target.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a window share or an
   *   entry share outside [0, 1] (axis `window.start`, `window.end` or
   *   `entry`; give a share from 0 to 1 or an event name), a window that
   *   closes before it opens (axis `window.end`; close it at or after its
   *   start), or a negative blend (axis `blend`; give 0 or more seconds).
   */
  export function row(
    props: IAutoMovieMotionHumanCut.IRow,
  ): IAutoMovieMotionHumanInterruptRow {
    share("window.start", props.window.start);
    share("window.end", props.window.end);
    share("entry", props.entry);
    if (
      typeof props.window.start === "number" &&
      typeof props.window.end === "number" &&
      props.window.end < props.window.start
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "window.end",
        value: props.window.end,
        feasible: {
          kind: "range",
          minimum: props.window.start,
          maximum: 1,
          unit: "",
        },
        reason: `the window closes at ${props.window.end}, before it opens at ${props.window.start}`,
        fix: "close the window at or after its start",
      });
    if (props.blend !== undefined && !(props.blend >= 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "blend",
        value: props.blend,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
        reason: `a blend of ${props.blend} s`,
        fix: "give the blend 0 or more seconds",
      });
    const { target: _, ...interrupt } = props;
    return interrupt;
  }

  /**
   * A law's whole cut table from its rows, grouped by target.
   *
   * Two rows on one target may not cover the same moment: windows given by
   * shares overlap when their spans share more than an endpoint (abutting
   * windows are fine), and windows given by event names overlap when they
   * name the same two events.
   *
   * @param props The rows.
   * @returns The table, for `IAutoMovieMotionHumanAuthoring.ILaw.interrupts`.
   * @throws {AutoMovieMotionHumanRefusal} `cut` for two rows on one target
   *   over overlapping windows (axis `rows[i]`; give the target one row per
   *   window, or windows that do not overlap); and whatever {@link row}
   *   refuses for a row.
   */
  export function table(
    props: IAutoMovieMotionHumanCut.ITable,
  ): IAutoMovieMotionHumanActionLaw["interrupts"] {
    const rows: Partial<
      Record<
        AutoMovieMotionHumanActionKey | "any",
        IAutoMovieMotionHumanInterruptRow[]
      >
    > = {};
    props.rows.forEach((cut: IAutoMovieMotionHumanCut.IRow, i: number): void => {
      const read: IAutoMovieMotionHumanInterruptRow = row(cut);
      const earlier: IAutoMovieMotionHumanInterruptRow[] = rows[cut.target] ?? [];
      if (
        earlier.some((other: IAutoMovieMotionHumanInterruptRow): boolean =>
          overlap(other.window, read.window),
        )
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "cut",
          axis: `rows[${i}]`,
          value: cut.target,
          reason: `two rows cut into ${cut.target} over overlapping windows`,
          fix: "give the target one row per window, or windows that do not overlap",
        });
      rows[cut.target] = [...earlier, read];
    });
    return rows;
  }
}

/*
 * Refuses a share outside [0, 1] on its axis; an event name passes.
 */
function share(axis: string, value: number | string): void {
  if (typeof value === "number" && !(value >= 0 && value <= 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: `a share of ${value} lies outside the action`,
      fix: "give a share from 0 to 1, or the name of an event",
    });
}

/*
 * Whether two windows cover a common moment: by their spans when both are
 * shares (a shared endpoint alone does not count), by their names when
 * either is named.
 */
function overlap(
  a: IAutoMovieMotionHumanInterruptRow.IWindow,
  b: IAutoMovieMotionHumanInterruptRow.IWindow,
): boolean {
  if (
    typeof a.start === "number" &&
    typeof a.end === "number" &&
    typeof b.start === "number" &&
    typeof b.end === "number"
  )
    return Math.max(a.start, b.start) < Math.min(a.end, b.end);
  return a.start === b.start && a.end === b.end;
}
