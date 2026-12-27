import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { sameInput } from "../span-recalling/sameInput";
import type { IPairLaw } from "../staging-reporting/IPairLaw";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import type { IKnownPair } from "./IKnownPair";
import { matchesPairProof } from "./matchesPairProof";
import { movedPairs } from "./movedPairs";
import { pairChanges } from "./pairChanges";
import { wholePairReadings } from "./wholePairReadings";

/**
 * Prepare to give what an earlier look at the same staging knows of a pair.
 *
 * An unchanged pair supplies a candidate for the complete search. At other seconds, or
 * where they moved for a part of the time, only a time in which a pair was clear tells enough: it is
 * clear there wherever nothing changed.
 *
 * The caller checks the shared search before using any candidate as an ordered result.
 * A restricted lower bound alone cannot supply its witnesses or its work budget.
 */
export function prepareEarlier(
  { last, pieces, schedule, staging }: Pick<AutoMovieKinematicsClearanceMeasuring.IProps, "last" | "pieces" | "schedule" | "staging">,
): (
  a: ISolidUnit,
  b: ISolidUnit,
  law: IPairLaw,
  time: IAutoMovieMotionInterval,
) => IEarlier | null {
  if (last === null || last.findings || (last.staging !== undefined && last.staging !== staging))
    return () => null;
  const isMoved: ReturnType<typeof movedPairs> | null = sameInput(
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
  const compared = new Map<number, Map<unknown, boolean>>();
  const sameRig = (body: number, rig: unknown): boolean => {
    if (last.staging === staging) return true;
    if (!rig) return false;
    let row = compared.get(body);
    if (!row) compared.set(body, row = new Map());
    const hit = row.get(rig);
    if (hit !== undefined) return hit;
    const same = sameInput(staging.bodies[body]!.rig, rig);
    row.set(rig, same);
    return same;
  };
  const index = (one: IMeasured): void => {
    const name: number | string = nameOf(one.clearance);
    const own: IMeasured[] | undefined = known.get(name);
    if (own === undefined) known.set(name, [one]);
    else own.push(one);
  };
  for (const one of last.measured) {
    if (one.parts) one.parts.forEach(index);
    else index(one);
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
    const entries: readonly IMeasured[] = (known.get(nameOf({ a, b })) ?? []).filter(
      ({ clearance, proof }: IMeasured): boolean =>
        clearance.statement === law.statement &&
        Object.is(clearance.gap, law.gap) &&
        matchesPairProof(proof, a, b, law, staging.staging.tolerance.time, false) &&
        sameRig(a.body, proof?.rigs?.[0]) && sameRig(b.body, proof?.rigs?.[1]),
    );
    if (entries.length === 0) return null;
    const unchanged: boolean = isMoved?.(a, b) === false;
    if (unchanged && wasAsked(a.body, b.body, time)) {
      // Breaches and open spans are sparse. Only the complete original search
      // accounts for the spaces between them and both sides of its cuts.
      const exact: readonly IMeasured[] = entries.filter(({ proof }: IMeasured): boolean =>
        proof !== undefined && Object.is(proof.domain.start, time.start) &&
        Object.is(proof.domain.end, time.end));
      const whole: readonly IKnownPair[] | null = wholePairReadings(exact, time);
      if (whole !== null) return { whole, proof: exact[0]!.proof };
    }
    // A point has no left-hand end. A split unit is replayed only as measured.
    if (a.split || b.split || time.start === time.end) return null;
    // The old cuts may differ from today's. Cover the clear pieces in time
    // order, asking one search for all gaps and changes between their ends.
    let covered: number = time.start;
    let start: number = time.end;
    let end: number = time.start;
    let least: number | null = Infinity;
    for (const { clearance, proof } of entries) {
      const { interval } = clearance;
      if (interval.start === interval.end && time.start <= interval.start && interval.start < time.end)
        return null;
      if (clearance.answer !== "clear" || proof?.count !== 1 || proof.index !== 0 ||
          !Object.is(proof.domain.start, interval.start) || !Object.is(proof.domain.end, interval.end))
        continue;
      const from: number = Math.max(time.start, interval.start);
      const to: number = Math.min(time.end, interval.end);
      if (from >= to || to <= covered) continue;
      if (from > covered) {
        start = Math.min(start, covered);
        end = Math.max(end, from);
      }
      const moved = unchanged ? null : changesOf(a, b, { start: from, end: to });
      if (moved !== null) {
        start = Math.min(start, moved.start);
        end = Math.max(end, moved.end);
      }
      least = least === null || clearance.least === null ? null : Math.min(least, clearance.least);
      covered = to;
    }
    if (covered < time.end) {
      start = Math.min(start, covered);
      end = time.end;
    }
    if (start > end)
      return { whole: [{ interval: time, answer: "clear", least, worst: null, missing: null }] };
    return start === time.start && end === time.end
      ? null
      : { changed: { start, end }, least };
  };
}

type IMeasured = AutoMovieKinematicsClearanceMeasuring.IMeasured;

/** All that is known of a pair, or its clear answer with the only time in which that may not stand. */
type IEarlier =
  | { readonly whole: readonly IKnownPair[]; readonly proof?: IMeasured["proof"] }
  | { readonly changed: IAutoMovieMotionInterval; readonly least: number | null };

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
