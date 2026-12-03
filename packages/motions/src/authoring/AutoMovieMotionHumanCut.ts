import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";

/**
 * Declares where a law's action may be cut into another: the legal window in
 * the source, how the change runs, where the target is entered and what it
 * keeps. The vocabulary blends a change of action by inertialization (Bollo
 * 2018), redirects a movement of the same family by superposing a new
 * minimum-jerk unit (Flash and Henis 1991), or continues a cycle on its
 * matching foot event; a cut the table does not declare is refused when the
 * performance is built.
 *
 * Use `row` for each declared cut and `table` to collect the rows for
 * `IAutoMovieMotionHumanAuthoring.IPrepare.interrupts`. A row names its
 * window by shares of the source in [0, 1], by the source's event names (the
 * phases' instants, such as `release`) or by a named window (`fromStroke`),
 * its entry by a share or a target event name, and its blend in seconds or by
 * name (`deliberate`), whose seconds are a default (`blend`). Most rows are an
 * inertialized cut entering the target at its start, so `kind` and `entry`
 * may be left out. Variation: none; a cut is a declaration.
 */
export namespace AutoMovieMotionHumanCut {
  /**
   * The seconds of a named blend: the default `cut.<name>`
   * (`AutoMovieMotionHumanDefaults.ENTRIES`), read as stated, since a cut
   * table is declared once for the law, outside any occurrence.
   *
   * Use it to read how long a named blend lasts; a row reads a named blend
   * itself, so pass `row` the name. Refusals: none. Skill and seed change
   * nothing.
   *
   * @param name The blend's name.
   * @returns Its seconds.
   */
  export function blend(name: IAutoMovieMotionHumanCut.Blend): number {
    const key: IAutoMovieMotionHumanDefault.Key = `cut.${name}`;
    return AutoMovieMotionHumanDefaults.ENTRIES[key].value as number;
  }

  /**
   * One declared cut, as the vocabulary reads it.
   *
   * Use it for each cut a law declares, then collect the rows into the law's
   * `interrupts` with `table`.
   *
   * A named window opens at the source's start (`anytime`) or at its
   * `stroke`, `strokeEnd` or `relax` instant and stays open to its end; a
   * named blend reads its seconds through {@link blend}.
   *
   * @param props The target action and the row: its window, kind
   *   (`inertialize` when absent), entry (0 when absent), what it keeps and
   *   the blend (0.2 s for an inertialized cut when absent).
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
    const window: IAutoMovieMotionHumanInterruptRow.IWindow =
      typeof props.window === "string" ? named(props.window) : props.window;
    const entry: number | string = props.entry ?? 0;
    share("window.start", window.start);
    share("window.end", window.end);
    share("entry", entry);
    if (
      typeof window.start === "number" &&
      typeof window.end === "number" &&
      window.end < window.start
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "window.end",
        value: window.end,
        feasible: {
          kind: "range",
          minimum: window.start,
          maximum: 1,
          unit: "",
        },
        reason: `the window closes at ${window.end}, before it opens at ${window.start}`,
        fix: "close the window at or after its start",
      });
    const duration: number | undefined =
      typeof props.blend === "string" ? blend(props.blend) : props.blend;
    if (duration !== undefined && duration < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "blend",
        value: duration,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
        reason: `a blend of ${duration} s`,
        fix: "give the blend 0 or more seconds",
      });
    return {
      window,
      kind: props.kind ?? "inertialize",
      entry,
      ...(props.keep === undefined ? {} : { keep: props.keep }),
      ...(duration === undefined ? {} : { blend: duration }),
      ...(props.marker === undefined ? {} : { marker: props.marker }),
    };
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
   * @returns The table typed as `IAutoMovieMotionHumanActionLaw.interrupts`.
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
    > = Object.create(null);
    props.rows.forEach((cut: IAutoMovieMotionHumanCut.IRow, i: number): void => {
      const read: IAutoMovieMotionHumanInterruptRow = row(cut);
      const earlier: IAutoMovieMotionHumanInterruptRow[] =
        rows[cut.target] ?? [];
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
      earlier.push(read);
      rows[cut.target] = earlier;
    });
    return rows;
  }

  /**
   * Declare a cut from one cycle to another at an event both publish.
   *
   * Declare the row in `table` and schedule the source cut at an occurrence of
   * `marker`, for example `until({ type: "event", event: "leftHeelStrike2" })`.
   * The cut must be inside the declared window and at an event named `marker`
   * or `marker` followed by digits. The target enters at its earliest matching
   * event. Give the two motions matching support goals at that boundary.
   *
   * The row names `stanceFoot` in `keep` and the `smooth` blend unless given.
   * Follows the shared markers of Unreal Engine Sync Groups. Godot's
   * `AnimationNodeSync` (`8bcb798`, `scene/animation/animation_blend_tree.h`)
   * supplies the synchronization setting for blend nodes.
   *
   * @param props The target, marker, window, blend and what it keeps.
   * @returns The row, for `table`.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `window.start` or
   *   `window.end` outside 0 to 1 or reversed: give shares in order; `parameter` on
   *   `blend` below 0: give 0 or more seconds. Placement refuses a source cut
   *   off the marker or a target without the marker.
   */
  export function phase(
    props: IAutoMovieMotionHumanCut.IPhase,
  ): IAutoMovieMotionHumanCut.IRow {
    const authored: IAutoMovieMotionHumanCut.IRow = {
      target: props.target,
      kind: "phase",
      window: props.window ?? "anytime",
      marker: props.marker,
      entry: props.marker,
      blend: props.blend ?? "smooth",
      keep: props.keep ?? ["stanceFoot"],
    };
    row(authored);
    return authored;
  }
}

/*
 * The named windows: from the source's start or one of its phrase instants to
 * its end.
 */
const WINDOWS: Readonly<
  Record<
    IAutoMovieMotionHumanCut.Window,
    IAutoMovieMotionHumanInterruptRow.IWindow
  >
> = {
  anytime: { start: 0, end: 1 },
  fromStroke: { start: "stroke", end: 1 },
  fromStrokeEnd: { start: "strokeEnd", end: 1 },
  fromRelax: { start: "relax", end: 1 },
};

/*
 * The window of an authored name.
 */
function named(
  name: IAutoMovieMotionHumanCut.Window,
): IAutoMovieMotionHumanInterruptRow.IWindow {
  return WINDOWS[name];
}

/*
 * Refuses a share outside [0, 1] on its axis; an event name passes.
 */
function share(axis: string, value: number | string): void {
  if (typeof value === "number" && (value < 0 || value > 1))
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
