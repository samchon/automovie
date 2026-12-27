import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPairLaw } from "../staging-reporting/IPairLaw";
import type { IPlacedUnits } from "../staging-reporting/IPlacedUnits";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import { placeUnits } from "../staging-reporting/placeUnits";
import type { IKnownPair } from "./IKnownPair";
import type { IPairTable } from "./IPairTable";
import type { IProvenPair } from "./IProvenPair";
import { boundApartLinks } from "./boundApartLinks";
import { joinMeasured } from "./joinMeasured";
import { openContext } from "./openContext";
import { prepareEarlier } from "./prepareEarlier";
import { preparePairTable } from "./preparePairTable";
import { provePlaced } from "./provePlaced";

/**
 * Prove each pair of the bodies that are looked at, over each time in which its gap stays the same.
 *
 * A pair whose links have not moved to each other since the last look takes its answer from there, and
 * one that was clear is proven again only over the time in which they did. One whose boxes stay apart by
 * more than its gap is clear by them.
 */
export function measureClearances(
  props: AutoMovieKinematicsClearanceMeasuring.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[], readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[]> {
  const { ground, later, moving, pieces, prepared, schedule, staging } = props;
  const context: IMeasureContext = ground?.open(pieces) ??
    openContext({ staging, schedule, pieces });
  const { motion } = context;
  const { during, shapes, times }: IPairTable = preparePairTable(
    context,
    prepared.rules,
    [...moving, ...later].flatMap(({ interval }) => [
      interval.start,
      interval.end,
    ]),
    ground?.pairs,
  );
  const earlier: ReturnType<typeof prepareEarlier> = prepareEarlier(props);

  const measured: AutoMovieKinematicsClearanceMeasuring.IMeasured[] = [];
  const add = ({ a, b, law }: IPair, found: IKnownPair): void => {
    measured.push({
      clearance: { ...pairOf(a, b, law), ...found },
      away: law.away,
      yields: law.yields,
    });
  };
  for (const interval of times) {
    const own: ReadonlySet<number> = bodiesDuring(moving, interval);
    if (own.size === 0) continue;
    const open: ReadonlySet<number> = bodiesDuring(later, interval);
    const { lawOf, units, candidates }: IPairTable.IDuring = during(interval);
    const others: ((unit: number) => readonly number[]) | undefined = candidates?.();
    // Units of one link with one gap were found together, so their answer counts once.
    const taken: Set<AutoMovieKinematicsClearanceMeasuring.IMeasured> = new Set();
    const asked: Map<string, { readonly time: IAutoMovieMotionInterval; readonly pairs: IPair[] }> = new Map();
    // Units that wait for their movement are asked by nobody here, and two of others by nobody at all.
    const seen: number[] = [];
    const ownSeen: number[] = [];
    for (let i: number = 0; i < units.length; ++i) {
      const { body } = units[i]!;
      if (open.has(body)) continue;
      seen.push(i);
      if (own.has(body)) ownSeen.push(i);
    }
    // Both lists rise, so what lies behind a unit begins farther on for each one.
    let nextSeen: number = 0;
    let nextOwn: number = 0;
    for (const i of seen) {
      ++nextSeen;
      const a: ISolidUnit = units[i]!;
      const aOwn: boolean = own.has(a.body);
      if (aOwn) ++nextOwn;
      const row: readonly number[] = others?.(i) ?? (aOwn ? seen : ownSeen);
      for (
        let k: number = others !== undefined ? 0 : aOwn ? nextSeen : nextOwn;
        k < row.length;
        ++k
      ) {
        const j: number = row[k]!;
        if (j <= i) continue;
        const b: ISolidUnit = units[j]!;
        if ((!aOwn && !own.has(b.body)) || open.has(b.body)) continue;
        const law: IPairLaw | string | null = lawOf(a, b);
        // Where nobody states a distance the report says so. There is nothing to keep here.
        if (law === null || typeof law === "string") continue;
        const known: ReturnType<typeof earlier> = earlier(a, b, law, interval);
        if (known !== null && "whole" in known) {
          if (!taken.has(known.of))
            for (const one of known.whole) add({ a, b, law, rest: null }, one);
          taken.add(known.of);
          continue;
        }
        const time: IAutoMovieMotionInterval = known?.changed ?? interval;
        const key: string = `${time.start} ${time.end}`;
        const group: IPair[] | undefined = asked.get(key)?.pairs;
        const pair: IPair = { a, b, law, rest: known };
        if (group === undefined) asked.set(key, { time, pairs: [pair] });
        else group.push(pair);
      }
    }
    for (const { time, pairs } of asked.values())
      measurePairs(pairs, time, interval);
  }
  return { success: true, value: joinMeasured(measured) };

  /**
   * Measure pairs over a part of the time in which their gaps stay the same.
   *
   * @param interval All of that time. A pair that was asked for a part of it is known to be clear in the rest.
   */
  function measurePairs(
    all: readonly IPair[],
    time: IAutoMovieMotionInterval,
    interval: IAutoMovieMotionInterval,
  ): void {
    const apart: ReadonlySet<number> = new Set(
      all.flatMap(({ a, b, law }) => (law.type === "inside"
        ? []
        : [a.body, b.body])),
    );
    const distance: ReturnType<typeof boundApartLinks> | null = apart.size > 0
      ? boundApartLinks(motion, [...apart], time)
      : null;
    const clear = (pair: IPair, least: number): void =>
      add(pair, {
        interval,
        answer: "clear",
        worst: null,
        missing: null,
        least: pair.rest === null
          ? least
          : pair.rest.least === null
            ? null
            : Math.min(pair.rest.least, least),
      });
    const asked: IPair[] = [];
    for (const pair of all) {
      const { a, b, law } = pair;
      // `boundApartLinks` returns 0 on AABB overlap or missing links, so only strictly positive separation proves clearance.
      const least: number = law.type === "inside" || distance === null
        ? 0
        : distance(a.body, a.link, b.body, b.link);
      if (least > 0 && least > law.gap) clear(pair, least);
      else asked.push(pair);
    }
    if (asked.length === 0) return;
    const near: readonly ISolidUnit[] = [
      ...new Set(asked.flatMap(({ a, b }) => [a, b])),
    ];
    const numbers: ReadonlyMap<ISolidUnit, number> = new Map(
      near.map((unit, number) => [unit, number]),
    );
    const placed: IPlacedUnits = placeUnits(motion, near, time, shapes);
    const known: IPair[] = [];
    const whole: IAskedPair[] = [];
    for (const pair of asked) {
      const [a, b]: readonly [number, number] = [
        numbers.get(pair.a)!,
        numbers.get(pair.b)!,
      ];
      const missing: string | null = placed.missing[a] ??
        placed.missing[b] ??
        null;
      if (missing !== null) {
        add(pair, {
          interval: time,
          answer: "untested",
          least: null,
          worst: null,
          missing,
        });
        continue;
      }
      known.push(pair);
      whole.push({ a, b, law: pair.law });
    }
    for (
      const [index, proven] of
      provePlaced(placed, whole, time, staging.staging.tolerance.time).entries()
    ) {
      const pair: IPair = known[index]!;
      if (proven.breaches.length === 0 && proven.open.length === 0)
        clear(pair, proven.least);
      else for (const one of missesOf(proven)) add(pair, one);
    }
  }
}

/** Two units with what they have to keep. */
interface IPair {
  readonly a: ISolidUnit;
  readonly b: ISolidUnit;
  readonly law: IPairLaw;

  /** What is known of them in the rest of the time, where they are clear, or `null` when all of it is asked. */
  readonly rest: { readonly least: number | null } | null;
}

/** The bodies that are named over the whole of a time. */
function bodiesDuring(
  spans: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[],
  { start, end }: IAutoMovieMotionInterval,
): ReadonlySet<number> {
  const found: Set<number> = new Set();
  for (const { body, interval } of spans)
    if (interval.start <= start && end <= interval.end) found.add(body);
  return found;
}

function pairOf(
  a: ISolidUnit,
  b: ISolidUnit,
  { gap, statement }: IPairLaw,
): Pick<IAutoMovieResolvedClearance, "a" | "b" | "gap" | "statement"> {
  return {
    a: { body: a.body, link: a.link },
    b: { body: b.body, link: b.link },
    gap,
    statement,
  };
}

/** One entry for each time in which a pair does not keep its gap or may not. */
function missesOf({ breaches, open }: IProvenPair): readonly IKnownPair[] {
  return [
    ...breaches.map((one): IKnownPair => ({ ...one, answer: "below", missing: null })),
    ...open.map((one): IKnownPair => ({ ...one, answer: "untested", least: null, worst: null })),
  ];
}
