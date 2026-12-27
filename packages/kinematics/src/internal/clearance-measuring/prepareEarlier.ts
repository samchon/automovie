import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { sameContent } from "../frame-reading/sameContent";
import type { IPairLaw } from "../staging-reporting/IPairLaw";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import type { IKnownPair } from "./IKnownPair";
import { movedPairs } from "./movedPairs";
import { pairChanges } from "./pairChanges";

/**
 * Prepare to give what an earlier look at the same staging knows of a pair.
 *
 * At the same seconds every answer stands whose links have not moved to each other. At other ones, or
 * where they moved for a part of the time, only a time in which a pair was clear tells enough: it is
 * clear there wherever nothing changed.
 *
 * @returns Gives what is known of a pair with its law over a time, or `null` for nothing.
 */
export function prepareEarlier(
  { last, pieces, schedule, staging }: Pick<AutoMovieKinematicsClearanceMeasuring.IProps, "last" | "pieces" | "schedule" | "staging">,
): (
  a: ISolidUnit,
  b: ISolidUnit,
  law: IPairLaw,
  time: IAutoMovieMotionInterval,
) => IEarlier | null {
  if (last === null) return () => null;
  const isMoved: ReturnType<typeof movedPairs> | null = sameContent(
    last.schedule.seconds,
    schedule.seconds,
  )
    ? movedPairs(staging, last.pieces, pieces)
    : null;
  const changesOf: ReturnType<typeof pairChanges> = pairChanges(
    staging,
    last.pieces,
    pieces,
  );
  const known: Map<number | string, IMeasured[]> = new Map();
  for (const one of last.measured) {
    const name: number | string = nameOf(one.clearance);
    const own: IMeasured[] | undefined = known.get(name);
    if (own === undefined) known.set(name, [one]);
    else own.push(one);
  }
  let lookedAt: IAutoMovieMotionInterval | undefined;
  let looked: ReadonlySet<number> = new Set();
  let waited: ReadonlySet<number> = new Set();
  /** Whether that look has seen two bodies over this whole time. */
  const wasAsked = (
    a: number,
    b: number,
    time: IAutoMovieMotionInterval,
  ): boolean => {
    if (time !== lookedAt) {
      lookedAt = time;
      const { start, end } = time;
      looked =
        new Set(last.moving.filter((one) => one.interval.start <= start && end <= one.interval.end).map((
        { body },
      ) => body));
      waited =
        new Set(last.later.filter((one) => one.interval.start < end && start < one.interval.end).map((
        { body },
      ) => body));
    }
    return (looked.has(a) || looked.has(b)) && !waited.has(a) && !waited.has(b);
  };
  return (a, b, law, time) => {
    const entries: readonly IMeasured[] = (known.get(nameOf({ a, b })) ?? []).filter((
      { clearance },
    ): boolean =>
      clearance.statement === law.statement && Object.is(clearance.gap, law.gap));
    if (entries.length === 0) return null;
    if (isMoved?.(a, b) === false && wasAsked(a.body, b.body, time)) {
      const found: (readonly IKnownPair[] | null)[] = entries.map(
        ({ clearance }) => clip(clearance, time),
      );
      const whole: readonly IKnownPair[] = found.flatMap((one) => one ?? []);
      if (whole.length > 0 && !found.includes(null))
        return { of: entries[0]!, whole };
    }
    // joinMeasured keeps the link numbers but loses which solids proved a clear interval.
    // A different unit of that link may even have breached the same gap inside it.
    // Only the complete answer above can be replayed for such a pair.
    if (a.split || b.split) return null;
    // Entries of one pair that are clear do not touch each other, so the longest one tells the most.
    const reachOf = ({ clearance: { answer, interval } }: IMeasured): number =>
      answer === "clear"
        ? Math.min(interval.end, time.end) - Math.max(interval.start, time.start)
        : -1;
    const clear: IMeasured = entries.reduce(
      (most, one) => (reachOf(one) > reachOf(most) ? one : most),
    );
    const reach: number = reachOf(clear);
    if (reach < 0 || (reach === 0 && time.start < time.end)) return null;
    const { interval, least } = clear.clearance;
    const seen: IAutoMovieMotionInterval = {
      start: Math.max(interval.start, time.start),
      end: Math.min(interval.end, time.end),
    };
    const moved: IAutoMovieMotionInterval | null = changesOf(a, b, seen);
    // What that look did not reach is asked as if it had changed.
    const start: number = seen.start > time.start
      ? time.start
      : (moved?.start ?? seen.end);
    const end: number = seen.end < time.end
      ? time.end
      : (moved?.end ?? seen.start);
    if (moved === null && seen.start === time.start && seen.end === time.end)
      return { of: clear, whole: [{ interval: time, answer: "clear", least, worst: null, missing: null }] };
    return start === time.start && end === time.end
      ? null
      : { of: clear, changed: { start, end }, least };
  };
}

type IMeasured = AutoMovieKinematicsClearanceMeasuring.IMeasured;

/** All that is known of a pair, or its clear answer with the only time in which that may not stand. */
type IEarlier =
  | { readonly of: IMeasured; readonly whole: readonly IKnownPair[] }
  | { readonly of: IMeasured; readonly changed: IAutoMovieMotionInterval; readonly least: number | null };

/** Name two links by one number, which is far cheaper than a text, and by a text where they are too many for one. */
function nameOf(
  { a, b }: Pick<IAutoMovieResolvedClearance, "a" | "b">,
): number | string {
  const numbers: readonly number[] = [a.body, a.link, b.body, b.link];
  return numbers.every((one: number): boolean => one >= 0 && one < SIDE)
    ? numbers.reduce(
        (name: number, one: number): number => name * SIDE + one,
        0,
      )
    : numbers.join(" ");
}

/** Four numbers below it stand in one whole number of 48 bits. */
const SIDE: number = 4096;

/**
 * The part of an earlier answer inside a time, if they share more than a border.
 *
 * Returns `null` when a previous breach's `worst` second lies outside the clipped subinterval,
 * so the caller re-measures instead of associating the old `least` with a clamped timestamp.
 */
function clip(
  one: IAutoMovieResolvedClearance,
  { start, end }: IAutoMovieMotionInterval,
): readonly IKnownPair[] | null {
  const from: number = Math.max(one.interval.start, start);
  const to: number = Math.min(one.interval.end, end);
  if (
    from > to ||
    (from === to &&
    start < end &&
    one.interval.start < one.interval.end)
  )
    return [];
  const { answer, least, missing, worst } = one;
  // An earlier answer records the minimum but not the state at a new cut.
  // Reobserve a split breach so that joining the two sides has both witnesses.
  if (
    answer === "below" &&
    (from !== one.interval.start ||
    to !== one.interval.end)
  )
    return null;
  if (worst !== null && (worst < from || worst > to)) return null;
  return [
    {
      interval: { start: from, end: to },
      answer,
      least,
      missing,
      worst,
    },
  ];
}
