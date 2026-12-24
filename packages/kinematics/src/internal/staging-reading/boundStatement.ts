import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingApproach,
} from "@automovie/interface";

import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import type { PlainStatement } from "./PlainStatement";
import type { ReadingPath } from "./ReadingPath";
import { addDuration } from "./addDuration";
import { findMoment } from "./findMoment";
import { isMoment } from "./isMoment";

/** Write the bounds that one statement puts between its moments. */
export function boundStatement(
  reading: IReading,
  entry: IReadingEntry,
  statement: PlainStatement,
  from: number,
  to: number,
  { frames }: INamedParts,
): void {
  const { address, segments, scope } = entry;
  const { time } = reading.staging.tolerance;
  if (statement.type === "instant") {
    boundInstant(statement);
    return;
  }
  const single: boolean = "when" in statement &&
    statement.when.type === "moment";
  if (single === false && statement.type !== "replace") {
    const least: number = Math.max(time, rampOf(statement));
    if (statement.type !== "keys" || rampOf(statement) > time)
      bound(from, to, isWhole(from, to) ? 0 : least);
  }
  if (statement.type === "base" && isMoment(statement.ramp)) {
    const over: number = momentOf(statement.ramp, ["ramp"]);
    bound(from, over, 0);
    bound(over, to, 0);
  }
  boundRows(statement, []);
  if (statement.type === "goal")
    boundApproach(statement.approach as IAutoMovieStagingApproach | undefined, to, ["approach"]);
  if (statement.type === "relation")
    boundApproach(statement.begin?.approach as IAutoMovieStagingApproach | undefined, from, ["begin", "approach"]);

  function boundInstant(
    { bounds, at }: Extract<PlainStatement, { readonly type: "instant" }>,
  ): void {
    let reach: number = 0;
    bounds?.forEach(
      (
        { after, least = -Infinity, most = Infinity, prefers = null },
        index: number,
      ): void => {
        const wish: IAutoMovieResolvedDuration["prefers"] = prefers === null || typeof prefers === "number"
          ? prefers
          : {
              type: "reach",
              frame: frames[reach++] as IAutoMovieResolvedFrame,
              to: frames[reach++] as IAutoMovieResolvedFrame,
              distance: prefers.distance,
              seconds: prefers.seconds,
              power: prefers.power,
            };
        addDuration(
          reading,
          address,
          momentOf(after, ["bounds", index, "after"]),
          to,
          least,
          most,
          wish,
        );
      },
    );
    if (at?.type === "event" && at.after !== undefined)
      bound(momentOf(at.after, ["at", "after"]), to, 0);
    let around: IReadingScope | null = scope;
    while (around !== null && around.cycle === null) around = around.parent;
    // Nothing else would keep a free moment of a pass from coming before the pass.
    if (bounds === undefined && at === undefined && around !== null)
      bound(momentOf({ type: "edge", statement: around.cycle!.entry.node.id, side: "begin" }, []), to, 0);
  }

  function boundApproach(
    approach: IAutoMovieStagingApproach | undefined,
    wish: number,
    place: ReadingPath,
  ): void {
    if (approach === undefined) return;
    const begin: number = approach.from === undefined
      ? -1
      : momentOf(approach.from, [...place, "from"]);
    bound(begin, wish, time);
    approach.own?.forEach(
      ({ from: start, later = 0, beside }, index: number): void => {
        const own: ReadingPath = [...place, "own", index];
        const base: number = start === undefined
          ? begin
          : momentOf(start, [...own, "from"]);
        bound(base, wish, (later as number) + time);
        beside?.forEach(({ from: one, to: other }, movement: number): void => {
          const first: number = momentOf(one, [
            ...own,
            "beside",
            movement,
            "from",
          ]);
          bound(base, first, 0);
          bound(
            first,
            momentOf(other, [...own, "beside", movement, "to"]),
            time,
          );
          bound(first, wish, time);
        });
      },
    );
  }

  function boundRows(value: unknown, place: ReadingPath): void {
    if (
      typeof value !== "object" ||
      value === null ||
      ArrayBuffer.isView(value)
    )
      return;
    if (Array.isArray(value) === false) {
      for (const [field, inner] of Object.entries(value))
        boundRows(inner, [...place, field]);
      return;
    }
    let before: number = -1;
    value.forEach((row: unknown, index: number): void => {
      const at: unknown = typeof row === "object" && row !== null && "at" in row
        ? row.at
        : undefined;
      if (isMoment(at)) {
        const moment: number = momentOf(at, [...place, index, "at"]);
        bound(before, moment, isWhole(before, moment) ? 0 : time);
        before = moment;
      }
      boundRows(row, [...place, index]);
    });
  }

  function momentOf(
    moment: IAutoMovieInstantReference,
    place: ReadingPath,
  ): number {
    return findMoment(reading, entry, moment, [...segments, ...place]);
  }

  function bound(first: number, last: number, least: number): void {
    if (first >= 0 && last >= 0 && (first !== last ||
      least > 0))
      addDuration(reading, address, first, last, least);
  }

  /** Whether an interval is the whole staging, which may be one still moment. */
  function isWhole(first: number, last: number): boolean {
    const [begin, end] = [
      reading.named.get(first) ?? first,
      reading.named.get(last) ?? last,
    ];
    return end === 1 && (begin === 0 || reading.moments[begin]?.second === 0);
  }
}

/** Seconds that a statement needs to grow and to fade. */
function rampOf(statement: PlainStatement): number {
  if (statement.type === "relation")
    return (statement.begin?.over ??
    0) +
    (statement.end?.over ??
    0);
  if (statement.type === "addition") return 2 * statement.ramp;
  const own: number = statement.type === "base" && typeof statement.ramp === "number"
    ? statement.ramp
    : 0;
  return "pace" in statement && statement.pace.type === "even"
    ? Math.max(own, 2 * statement.pace.ramp)
    : own;
}
