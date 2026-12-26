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
import type { IPairTable } from "./IPairTable";
import type { IProvenPair } from "./IProvenPair";
import { boundApartLinks } from "./boundApartLinks";
import { joinMeasured } from "./joinMeasured";
import { movedPairs } from "./movedPairs";
import { openContext } from "./openContext";
import { preparePairTable } from "./preparePairTable";
import { provePlaced } from "./provePlaced";

/**
 * Prove each pair of the bodies that are looked at, over each time in which its gap stays the same.
 *
 * A pair whose links have not moved to each other since the last look takes its answer from there.
 * One whose boxes stay apart by more than its gap is clear by them.
 */
export function measureClearances(
  { ground, last, later, moving, pieces, prepared, schedule, staging }: AutoMovieKinematicsClearanceMeasuring.IProps,
  bound: typeof boundApartLinks = boundApartLinks,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[], readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[]> {
  const context: IMeasureContext = ground?.open(pieces) ?? openContext({ staging, schedule, pieces });
  const { motion } = context;
  const { during, times }: IPairTable = preparePairTable(
    context,
    prepared.rules,
    [...moving, ...later].flatMap(({ interval }) => [
      interval.start,
      interval.end,
    ]),
    ground?.pairs,
  );
  const isMoved: ReturnType<typeof movedPairs> = movedPairs(
    staging,
    last?.pieces ?? null,
    pieces,
  );
  let lookedAt: IAutoMovieMotionInterval | undefined;
  let looked: ReadonlySet<number> = new Set();
  let waited: ReadonlySet<number> = new Set();
  const knownNumeric: Map<number, AutoMovieKinematicsClearanceMeasuring.IMeasured[]> = new Map();
  const knownFallback: Map<string, AutoMovieKinematicsClearanceMeasuring.IMeasured[]> = new Map();
  for (const one of last?.measured ?? []) {
    const { a, b } = one.clearance;
    const packed: number = packPair(a.body, a.link, b.body, b.link);
    if (packed >= 0) {
      let bucket = knownNumeric.get(packed);
      if (bucket === undefined) {
        bucket = [];
        knownNumeric.set(packed, bucket);
      }
      bucket.push(one);
    } else {
      const key: string = nameOf(one.clearance);
      let bucket = knownFallback.get(key);
      if (bucket === undefined) {
        bucket = [];
        knownFallback.set(key, bucket);
      }
      bucket.push(one);
    }
  }

  const measured: AutoMovieKinematicsClearanceMeasuring.IMeasured[] = [];
  for (const interval of times) {
    const own: Set<number> = new Set();
    for (let i: number = 0; i < moving.length; ++i) {
      const one = moving[i]!;
      if (one.interval.start <= interval.start && interval.end <= one.interval.end)
        own.add(one.body);
    }
    if (own.size === 0) continue;
    const open: Set<number> = new Set();
    for (let i: number = 0; i < later.length; ++i) {
      const one = later[i]!;
      if (one.interval.start <= interval.start && interval.end <= one.interval.end)
        open.add(one.body);
    }
    const { lawOf, units, candidates }: IPairTable.IDuring = during(interval);
    const others: ((unit: number) => readonly number[]) | undefined = candidates?.();
    const asked: { readonly a: ISolidUnit; readonly b: ISolidUnit; readonly law: IPairLaw }[] = [];
    const add = (
      a: ISolidUnit,
      b: ISolidUnit,
      law: IPairLaw,
      found: IKnown,
    ): void => {
      measured.push({
        clearance: { ...pairOf(a, b, law), ...found },
        away: law.away,
        yields: law.yields,
      });
    };
    const takenNumeric: Map<number, { readonly statement: number; readonly gap: number }[]> = new Map();
    const takenFallback: Set<string> = new Set();
    const queued: (
      | {
          readonly kind: "known";
          readonly a: ISolidUnit;
          readonly b: ISolidUnit;
          readonly law: IPairLaw;
          readonly found: readonly IKnown[];
        }
      | {
          readonly kind: "check";
          readonly a: ISolidUnit;
          readonly b: ISolidUnit;
          readonly law: IPairLaw;
        }
    )[] = [];
    const apartBodies: Set<number> = new Set();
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
      for (let k: number = others !== undefined ? 0 : aOwn ? nextSeen : nextOwn; k < row.length; ++k) {
        const j: number = row[k]!;
        if (j <= i) continue;
        const b: ISolidUnit = units[j]!;
        if ((!aOwn && !own.has(b.body)) || open.has(b.body)) continue;
        const law: IPairLaw | string | null = lawOf(a, b);
        // Where nobody states a distance the report says so. There is nothing to keep here.
        if (law === null || typeof law === "string") continue;
        if (wasAsked(a.body, b.body, interval) && !isMoved(a, b)) {
          const packed: number = packPair(a.body, a.link, b.body, b.link);
          let entries: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[] | undefined;
          let fallbackKey: string = "";
          if (packed >= 0) {
            entries = knownNumeric.get(packed);
          } else {
            fallbackKey = nameOf(pairOf(a, b, law));
            entries = knownFallback.get(fallbackKey);
          }
          if (entries !== undefined) {
            const before: IKnown[] = [];
            let reusable: boolean = true;
            for (let k: number = 0; k < entries.length; ++k) {
              const c = entries[k]!.clearance;
              if (
                packed >= 0 &&
                (c.statement !== law.statement || !Object.is(c.gap, law.gap))
              )
                continue;
              const clipped = clip(c, interval);
              if (clipped === null) {
                reusable = false;
                break;
              }
              for (let m: number = 0; m < clipped.length; ++m) before.push(clipped[m]!);
            }
            if (reusable && before.length > 0) {
              // Units of one link with one gap were found together.
              let alreadyTaken: boolean = false;
              if (packed >= 0) {
                let list = takenNumeric.get(packed);
                if (list !== undefined) {
                  for (let k: number = 0; k < list.length; ++k) {
                    const entry = list[k]!;
                    if (entry.statement === law.statement && Object.is(entry.gap, law.gap)) {
                      alreadyTaken = true;
                      break;
                    }
                  }
                } else {
                  list = [];
                  takenNumeric.set(packed, list);
                }
                if (!alreadyTaken) {
                  list.push({ statement: law.statement, gap: law.gap });
                  queued.push({ kind: "known", a, b, law, found: before });
                }
              } else {
                alreadyTaken = takenFallback.has(fallbackKey);
                if (!alreadyTaken) {
                  takenFallback.add(fallbackKey);
                  queued.push({ kind: "known", a, b, law, found: before });
                }
              }
              continue;
            }
          }
        }
        queued.push({ kind: "check", a, b, law });
        if (law.type !== "inside") {
          apartBodies.add(a.body);
          apartBodies.add(b.body);
        }
      }
    }
    const distance: ReturnType<typeof boundApartLinks> | null =
      apartBodies.size > 0
        ? bound(motion, [...apartBodies], interval)
        : null;
    for (let q: number = 0; q < queued.length; ++q) {
      const item = queued[q]!;
      if (item.kind === "known") {
        for (let m: number = 0; m < item.found.length; ++m)
          add(item.a, item.b, item.law, item.found[m]!);
        continue;
      }
      const { a, b, law } = item;
      if (law.type !== "inside" && distance !== null) {
        const least: number = distance(a.body, a.link, b.body, b.link);
        // `boundApartLinks` returns 0 on AABB overlap or missing links, so only strictly positive separation proves clearance.
        if (least > 0 && least > law.gap) {
          add(a, b, law, { interval, answer: "clear", least, worst: null, missing: null });
          continue;
        }
      }
      asked.push({ a, b, law });
    }
    if (asked.length === 0) continue;
    const near: readonly ISolidUnit[] = [
      ...new Set(asked.flatMap(({ a, b }) => [a, b])),
    ];
    const numbers: ReadonlyMap<ISolidUnit, number> = new Map(
      near.map((unit, number) => [unit, number]),
    );
    const placed: IPlacedUnits = placeUnits(motion, near, interval);
    const pairs: readonly IAskedPair[] = asked.map(({ a, b, law }) => ({
      a: numbers.get(a)!,
      b: numbers.get(b)!,
      law,
    }));
    for (const pair of pairs) {
      const missing: string | null = placed.missing[pair.a] ??
        placed.missing[pair.b] ??
        null;
      if (missing !== null)
        add(near[pair.a]!, near[pair.b]!, pair.law, { interval, answer: "untested", least: null, worst: null, missing });
    }
    const whole: readonly IAskedPair[] = pairs.filter(
      ({ a, b }) => (placed.missing[a] ?? placed.missing[b] ?? null) === null,
    );
    for (const proven of provePlaced(placed, whole, interval, staging.staging.tolerance.time))
      for (const one of answersOf(proven, interval))
        add(near[proven.pair.a]!, near[proven.pair.b]!, proven.pair.law, one);
  }
  return { success: true, value: joinMeasured(measured) };

  /** Whether the last look has seen two bodies over this whole time. */
  function wasAsked(a: number, b: number, time: IAutoMovieMotionInterval): boolean {
    if (last === null) return false;
    if (time !== lookedAt) {
      lookedAt = time;
      const { start, end } = time;
      looked = new Set(last.moving.filter((one) => one.interval.start <= start && end <= one.interval.end).map(({ body }) => body));
      waited = new Set(last.later.filter((one) => one.interval.start < end && start < one.interval.end).map(({ body }) => body));
    }
    return (looked.has(a) || looked.has(b)) && !waited.has(a) && !waited.has(b);
  }
}

/** What is known of a pair over a time. */
type IKnown = Pick<IAutoMovieResolvedClearance, "interval" | "answer" | "least" | "worst" | "missing">;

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

/** Pack `(aBody, aLink, bBody, bLink)` into one 48-bit safe integer, or `-1` if out of range. */
function packPair(aBody: number, aLink: number, bBody: number, bLink: number): number {
  if (
    aBody < 0 || aBody >= 4096 ||
    aLink < 0 || aLink >= 4096 ||
    bBody < 0 || bBody >= 4096 ||
    bLink < 0 || bLink >= 4096
  )
    return -1;
  return ((aBody * 4096 + aLink) * 4096 + bBody) * 4096 + bLink;
}

function nameOf(
  { a, b, gap, statement }: Pick<IAutoMovieResolvedClearance, "a" | "b" | "gap" | "statement">,
): string {
  return `${a.body} ${a.link} ${b.body} ${b.link} ${statement} ${gap}`;
}

/**
 * The part of an earlier answer inside a time, if they share more than a border.
 *
 * Returns `null` when a previous breach's `worst` second lies outside the clipped subinterval,
 * so the caller re-measures instead of associating the old `least` with a clamped timestamp.
 */
function clip(
  one: IAutoMovieResolvedClearance,
  { start, end }: IAutoMovieMotionInterval,
): readonly IKnown[] | null {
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
  if (answer === "below" && (from !== one.interval.start || to !== one.interval.end)) return null;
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

/** One entry for a pair that keeps its gap, else one for each time in which it does not or may not. */
function answersOf(
  { breaches, least, open }: IProvenPair,
  interval: IAutoMovieMotionInterval,
): readonly IKnown[] {
  if (breaches.length === 0 && open.length === 0)
    return [{ interval, answer: "clear", least, worst: null, missing: null }];
  return [
    ...breaches.map((one): IKnown => ({ ...one, answer: "below", missing: null })),
    ...open.map((one): IKnown => ({ ...one, answer: "untested", least: null, worst: null })),
  ];
}
