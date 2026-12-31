import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingApproach,
} from "@automovie/interface";

import type { INamedParts } from "./INamedParts";
import type { IOwnEdge } from "./IOwnEdge";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingPart } from "./IReadingPart";
import type { IReadingScope } from "./IReadingScope";
import type { PlainStatement } from "./PlainStatement";
import { addDuration } from "./addDuration";
import { findMoment } from "./findMoment";
import { isMoment } from "./isMoment";
import { isWholeStaging } from "./isWholeStaging";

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
  // A named release can coincide with arrival through a later statement.
  const deferred: boolean = statement.type === "goal" && statement.when.type === "interval" &&
    statement.when.to !== null && statement.when.atCoincidence === "moment";
  const { part } = entry;
  if (part !== undefined) boundPart(part);
  else if (!single && !deferred && statement.type !== "replace" && statement.type !== "set") {
    const least: number = Math.max(time, rampOf(statement));
    // One key alone takes no time.
    if (statement.type !== "keys" || from !== to || rampOf(statement) > time) {
      if (from >= 0 && to >= 0 && "pace" in statement && statement.pace.type === "keyed")
        reading.tracks.push({ address, moments: [from, to], ordered: rampOf(statement) });
      else bound(from, to, isWholeStaging(reading, from, to) ? 0 : least);
    }
  }
  if (statement.type === "base" && isMoment(statement.ramp)) {
    const over: number = momentOf(statement.ramp, ["ramp"]);
    bound(from, over, 0);
    bound(over, to, 0);
  }
  if (statement.type === "base" || statement.type === "keys") {
    const { keys, ...rest } = statement;
    listTracks(keys);
    boundRows(rest, []);
  } else if (part === undefined || part.whole.entries[0] === entry)
    boundRows(statement, []);
  if (statement.type === "goal")
    boundApproach(statement.approach as IAutoMovieStagingApproach | undefined, from, ["approach"]);
  if (statement.type === "relation")
    boundApproach(statement.begin?.approach as IAutoMovieStagingApproach | undefined, from, ["begin", "approach"]);

  /**
   * Bound the time of a relation and of its exclusions once, and each part by itself. A part
   * takes the time in which it grows and fades only where the text tells that it has a time, because
   * exclusions that meet leave none.
   */
  function boundPart({ whole, from: after, to: before, ordered }: IReadingPart): void {
    const except = entry.exclusions ?? [];
    const exclusionEdge = (index: number, field: "from" | "to"): number => {
      const { origin, value } = except[index]!;
      const stated: IAutoMovieInstantReference | null = value[field];
      return stated === null ? 1 : momentOf(stated, ["except", origin, field]);
    };
    const [begin, end] = (["begin", "end"] as const).map((side): number =>
      momentOf({ type: "whole", entry, side }, []),
    ) as [number, number];
    if (whole.entries[0] === entry) {
      bound(begin, end, isWholeStaging(reading, begin, end) ? 0 : time);
      except.forEach((_, index: number): void => {
        const over: number = exclusionEdge(index, "to");
        const first: number = exclusionEdge(index, "from");
        if (first !== over) bound(first, over, time);
        if (index > 0) bound(exclusionEdge(index - 1, "to"), over, 0);
      });
    }
    // What the text does not place outside the relation lies within it.
    if (after !== null) bound(begin, exclusionEdge(after, "to"), 0);
    if (before !== null) bound(exclusionEdge(before, "from"), end, 0);
    const ramp: number = rampOf(statement);
    if (ordered && ramp > 0) bound(from, to, Math.max(time, ramp));
  }

  function boundInstant(
    { bounds, at }: Extract<PlainStatement, { readonly type: "instant" }>,
  ): void {
    let reach: number = 0;
    bounds?.forEach(
      (
        { after, least = -Infinity, most = Infinity, prefers = null, exactZero },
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
        // Resolve the preference once, including a draw. A coincident
        // moment still has to satisfy both independently stated bounds.
        const coincides = exactZero === true && wish === 0;
        addDuration(
          reading,
          address,
          momentOf(after, ["bounds", index, "after"]),
          to,
          coincides ? Math.max(0, least) : least,
          coincides ? Math.min(0, most) : most,
          coincides ? null : wish,
        );
      },
    );
    if (at?.type === "event" && at.after !== undefined)
      bound(momentOf(at.after, ["at", "after"]), to, 0);
    let around: IReadingScope | null = scope;
    while (around !== null && around.cycle === null) around = around.parent;
    // Nothing else would keep a free moment of a pass from coming before the pass.
    if (bounds === undefined && at === undefined && around !== null)
      bound(momentOf({ type: "own", entry: around.cycle!.entry, side: "begin" }, []), to, 0);
  }

  function boundApproach(
    approach: IAutoMovieStagingApproach | undefined,
    wish: number,
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): void {
    if (approach === undefined) return;
    const begin: number = approach.from === undefined
      ? -1
      : momentOf(approach.from, [...place, "from"]);
    approaches(begin, 0);
    approach.own?.forEach(
      ({ from: start, later = 0, beside }, index: number): void => {
        const own: AutoMovieGeometryRigReadingOperations.ReadingPath = [...place, "own", index];
        const base: number = start === undefined
          ? begin
          : momentOf(start, [...own, "from"]);
        approaches(base, later as number);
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

    /** List a way to the wish. It is bound once all ties between moments are known. */
    function approaches(start: number, later: number): void {
      if (start >= 0 && wish >= 0)
        reading.approaches.push({ address, from: start, to: wish, later });
    }
  }

  /**
   * List the keys of each coordinate. They are bound once all moments are known. Keys of different
   * coordinates have nothing to do with each other, so a list may tell one limb after another.
   */
  function listTracks(
    keys: readonly {
      readonly at: IAutoMovieInstantReference;
      readonly values: readonly { readonly of: string; readonly axis?: string }[];
    }[],
  ): void {
    const tracks: Map<string, Map<string | undefined, number[]>> = new Map();
    const keyMoments: number[] = statement.type === "keys" ? new Array<number>(keys.length) : [];
    for (let index: number = 0; index < keys.length; ++index) {
      const { at, values } = keys[index]!;
      const moment: number = momentOf(at, ["keys", index, "at"]);
      if (statement.type === "keys") keyMoments[index] = moment;
      if (moment < 0) continue;
      for (let v: number = 0; v < values.length; ++v) {
        const { of, axis } = values[v]!;
        let byAxis = tracks.get(of);
        if (byAxis === undefined) {
          byAxis = new Map();
          tracks.set(of, byAxis);
        }
        let list = byAxis.get(axis);
        if (list === undefined) {
          list = [];
          byAxis.set(axis, list);
        }
        list.push(moment);
      }
    }
    if (statement.type === "keys" && keyMoments.length > 0) {
      // The first and the last key are the edges of the statement, so the others lie between them.
      const first: number = keyMoments[0]!;
      const last: number = keyMoments[keyMoments.length - 1]!;
      const seen: Set<number> = new Set();
      for (let i: number = 0; i < keyMoments.length; ++i) {
        const moment: number = keyMoments[i]!;
        if (seen.has(moment)) continue;
        seen.add(moment);
        bound(first, moment, 0);
        bound(moment, last, 0);
      }
    }
    // The coordinates of one joint mostly share their keys.
    const listed: Map<string, readonly number[]> = new Map();
    for (const byAxis of tracks.values()) {
      for (const moments of byAxis.values())
        listed.set(moments.join(), moments);
    }
    for (const moments of listed.values())
      reading.tracks.push({ address, moments });
  }

  function boundRows(value: unknown, place: AutoMovieGeometryRigReadingOperations.ReadingPath): void {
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
        if (statement.type === "path" && statement.pace.type === "keyed") {
          if (before >= 0 && moment >= 0)
            reading.tracks.push({ address, moments: [before, moment], ordered: 0 });
        } else bound(before, moment, isWholeStaging(reading, before, moment) ? 0 : time);
        before = moment;
      }
      boundRows(row, [...place, index]);
    });
  }

  function momentOf(
    moment: IAutoMovieInstantReference | IOwnEdge,
    place:AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): number {
    return findMoment(reading, entry, moment, [...segments, ...place]);
  }

  function bound(first: number, last: number, least: number): void {
    if (first >= 0 && last >= 0 && (first !== last ||
      least > 0))
      addDuration(reading, address, first, last, least);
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
