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
import { boundLinks } from "../staging-reporting/boundLinks";
import { placeUnits } from "../staging-reporting/placeUnits";
import type { IPairTable } from "./IPairTable";
import { joinMeasured } from "./joinMeasured";
import { movedLinks } from "./movedLinks";
import { openContext } from "./openContext";
import { preparePairTable } from "./preparePairTable";
import type { ISampledPair } from "./ISampledPair";
import { samplePlaced } from "./samplePlaced";
import { spansBelow } from "./spansBelow";

/**
 * Read each pair of the bodies that are looked at, over each time in which its gap stays the same.
 *
 * A pair of which neither link has moved since the last look takes its answer from there. One
 * whose boxes stay apart by more than its gap is clear by them.
 */
export function measureClearances(
  { last, later, moving, pieces, prepared, schedule, staging }: AutoMovieKinematicsClearanceMeasuring.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[], readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[]> {
  const context: IMeasureContext = openContext({ staging, schedule, pieces });
  const { motion } = context;
  const { during, times }: IPairTable = preparePairTable(
    context,
    prepared.rules,
    [...moving, ...later].flatMap(({ interval }) => [
      interval.start,
      interval.end,
    ]),
  );
  const isMoved: ReturnType<typeof movedLinks> = movedLinks(
    staging,
    last?.pieces ?? null,
    pieces,
  );
  const known: Map<string, AutoMovieKinematicsClearanceMeasuring.IMeasured[]> = new Map();
  for (const one of last?.measured ?? []) {
    const key: string = nameOf(one.clearance);
    known.set(key, [...(known.get(key) ?? []), one]);
  }

  const measured: AutoMovieKinematicsClearanceMeasuring.IMeasured[] = [];
  for (const interval of times) {
    const covers = (
      spans: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[],
    ): ReadonlySet<number> =>
      new Set(
        spans.filter((one) => one.interval.start <= interval.start && interval.end <= one.interval.end).map(
          ({ body }) => body,
        ),
      );
    const [own, open]: readonly ReadonlySet<number>[] = [
      covers(moving),
      covers(later),
    ];
    if (own!.size === 0) continue;
    const { lawOf, units }: IPairTable.IDuring = during(interval);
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
    const distance: ReturnType<typeof boundLinks> = boundLinks(
      motion,
      [...new Set(units.map(({ body }) => body))],
      interval,
    );
    const taken: Set<string> = new Set();
    for (const [index, a] of units.entries())
      for (const b of units.slice(index + 1)) {
        if (
          (!own!.has(a.body) &&
          !own!.has(b.body)) ||
          open!.has(a.body) ||
          open!.has(b.body)
        )
          continue;
        const law: IPairLaw | string | null = lawOf(a, b);
        // Where nobody states a distance the report says so. There is nothing to keep here.
        if (law === null || typeof law === "string") continue;
        if (
          wasAsked(a.body, b.body, interval) &&
          !isMoved(a.body, a.link) &&
          !isMoved(b.body, b.link)
        ) {
          const key: string = nameOf(pairOf(a, b, law));
          const before: readonly IKnown[] = (known.get(key) ?? []).flatMap(
            ({ clearance }) => clip(clearance, interval),
          );
          if (before.length > 0) {
            // Units of one link with one gap were found together.
            if (!taken.has(key)) for (const one of before) add(a, b, law, one);
            taken.add(key);
            continue;
          }
        }
        const least: number = distance(a.body, a.link, b.body, b.link);
        if (law.type !== "inside" && least > law.gap)
          add(a, b, law, { interval, answer: "clear", least, worst: null, missing: null });
        else asked.push({ a, b, law });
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
    for (
      const sampled of
      samplePlaced(placed, whole, ({ law }) => law.gap, interval)
    )
      for (const one of answersOf(sampled, interval))
        add(near[sampled.pair.a]!, near[sampled.pair.b]!, sampled.pair.law, one);
  }
  return { success: true, value: joinMeasured(measured) };

  /** Whether the last look has seen two bodies over this whole time. */
  function wasAsked(
    a: number,
    b: number,
    { start, end }: IAutoMovieMotionInterval,
  ): boolean {
    if (last === null) return false;
    const isOf = (
      { body }: AutoMovieKinematicsClearanceMeasuring.ISpan,
    ): boolean => body === a ||
      body === b;
    return (
      last.moving.some((one) => isOf(one) && one.interval.start <= start && end <= one.interval.end) &&
      !last.later.some((one) => isOf(one) && one.interval.start < end && start < one.interval.end)
    );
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

function nameOf(
  { a, b, gap, statement }: Pick<IAutoMovieResolvedClearance, "a" | "b" | "gap" | "statement">,
): string {
  return [a.body, a.link, b.body, b.link, statement, gap].join(" ");
}

/** The part of an earlier answer inside a time, if they share more than a border. */
function clip(
  one: IAutoMovieResolvedClearance,
  { start, end }: IAutoMovieMotionInterval,
): readonly IKnown[] {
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
  return [
    {
      interval: { start: from, end: to },
      answer,
      least,
      missing,
      worst: worst === null ? null : Math.min(Math.max(worst, from), to),
    },
  ];
}

/** One entry for a pair that keeps its gap, else one for each time in which it does not. */
function answersOf(
  sampled: ISampledPair,
  interval: IAutoMovieMotionInterval,
): readonly IKnown[] {
  const { distances, missing, pair: { law } } = sampled;
  if (missing !== null)
    return [{ interval, answer: "untested", least: null, worst: null, missing }];
  const spans = spansBelow(sampled, law.gap - law.slack);
  if (spans.length > 0)
    return spans.map((span) => ({ ...span, answer: "below", missing: null }));
  const least: number = distances.reduce((one, other) => Math.min(one, other));
  return [{ interval, answer: "clear", least, worst: null, missing: null }];
}
