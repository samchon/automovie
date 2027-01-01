import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
  IAutoMovieResolvedRig,
  IAutoMovieRigSolidGround,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { ISolidSize } from "../staged-motion/ISolidSize";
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
import { pairSearch } from "./pairSearch";
import { prepareBodySpans } from "./prepareBodySpans";
import { prepareEarlier } from "./prepareEarlier";
import { preparePairTable } from "./preparePairTable";
import { provePlaced } from "./provePlaced";
import { samePairSearch } from "./samePairSearch";

/**
 * Prove each pair of the bodies that are looked at, over each time in which its gap stays the same.
 *
 * Box bounds are independent. The remaining pairs share placement cuts and a pose budget.
 * Replay their observations in order only for that entire search.
 *
 * @param work Charged the bodies and pairs before they are looked up, and the links before each bound and placement.
 */
export function measureClearances(
  props: AutoMovieKinematicsClearanceMeasuring.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<
  AutoMovieKinematicsClearanceMeasuring.IMeasurements,
  AutoMovieKinematicsClearanceMeasuring.IMeasurements
> {
  const { ground, later, moving, pieces, prepared, schedule, staging } = props;
  work?.debit("dependencies", staging.bodies.length + pieces.length + moving.length + later.length);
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
  const history = [props.last, props.lastSearch, props.besideSearch].filter(
    (last, index, all): last is AutoMovieKinematicsClearanceMeasuring.ILast =>
      !!last && !last.findings && all.indexOf(last) === index,
  ).map((last) => {
    let read: ReturnType<typeof prepareEarlier> | undefined;
    return {
      last,
      reader: () => {
        read ??= prepareEarlier({ last, pieces, schedule, staging });
        return read;
      },
    };
  });
  const solidCache = new Map<
    IAutoMovieResolvedRig,
    Map<
      number,
      {
        readonly sizes: readonly ISolidSize[];
        readonly grounds: readonly IAutoMovieRigSolidGround[];
      }
    >
  >();

  const measured: AutoMovieKinematicsClearanceMeasuring.IMeasured[] = [];
  const findings: StagedFinding[] = [];
  const searches = new Map<AutoMovieKinematicsClearanceMeasuring.IPairProof, AutoMovieKinematicsClearanceMeasuring.ISearchEntry>();
  const add = (
    { a, b, law }: IPair,
    found: IKnownPair,
    domain: IAutoMovieMotionInterval = found.interval,
    count: number = 1,
    index: number = 0,
    search: AutoMovieKinematicsClearanceMeasuring.IPairSearch | null = null,
    pair: number = 0,
    absent?: readonly [string | null, string | null],
  ): void => {
    const entry: AutoMovieKinematicsClearanceMeasuring.IMeasured = {
      clearance: { ...pairOf(a, b, law), ...found },
      away: law.away,
      yields: law.yields,
      proof: {
        a: a.numbers,
        b: b.numbers,
        type: law.type,
        isFirstInside: law.isFirstInside,
        slack: law.slack,
        resolution: staging.staging.tolerance.time,
        domain,
        rigs: [staging.bodies[a.body]!.rig, staging.bodies[b.body]!.rig],
        ...(search === null ? {} : { budgeted: true }),
        ...(absent && { absent }),
        count,
        index,
        ...(found.startsBelow === undefined ? {} : { startsBelow: found.startsBelow }),
        ...(found.endsBelow === undefined ? {} : { endsBelow: found.endsBelow }),
      },
    };
    measured.push(entry);
    if (search) searches.set(entry.proof!, { search, pair });
  };
  const movingAt = prepareBodySpans(moving);
  const waitingAt = prepareBodySpans(later);
  for (const interval of times) {
    const own: ReadonlySet<number> = movingAt(interval);
    if (own.size === 0) continue;
    const open: ReadonlySet<number> = waitingAt(interval);
    const { lawOf, units, candidates }: IPairTable.IDuring = during(interval);
    work?.debit("dependencies", units.length);
    const others: ((unit: number) => readonly number[]) | undefined = candidates?.();
    const asked: IPair[] = [];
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
      const first: number = others !== undefined ? 0 : aOwn ? nextSeen : nextOwn;
      work?.debit("dependencies", row.length - first);
      for (let k: number = first; k < row.length; ++k) {
        const j: number = row[k]!;
        if (j <= i) continue;
        const b: ISolidUnit = units[j]!;
        if ((!aOwn && !own.has(b.body)) || open.has(b.body)) continue;
        const law: IPairLaw | string | null = lawOf(a, b);
        // Where nobody states a distance the report says so. There is nothing to keep here.
        if (law === null || typeof law === "string") continue;
        asked.push({ a, b, law });
      }
    }
    if (asked.length > 0) measurePairs(asked, interval);
  }
  const joined = joinMeasured(measured);
  // Each link's answer describes that link alone. Search order and sibling
  // placements can only authorize reuse of this entire collection.
  const value = searches.size ? Object.assign(joined, { searches }) : joined;
  return answerWith(value, findings);

  function measurePairs(
    all: readonly IPair[],
    time: IAutoMovieMotionInterval,
  ): void {
    const clear = (least: number): IKnownPair => ({
      interval: time, answer: "clear", worst: null, missing: null, least,
    });
    const remaining: IPair[] = [];
    const apartLinks: Map<number, Set<number>> = new Map();
    const recordApart = (body: number, link: number): void => {
      let set = apartLinks.get(body);
      if (set === undefined) {
        set = new Set();
        apartLinks.set(body, set);
      }
      set.add(link);
    };
    const recalledSource = history[0]?.last;
    const recalledRead = history[0]?.reader() ?? null;
    let recalledSearch: AutoMovieKinematicsClearanceMeasuring.IPairSearch | undefined;
    let recalledRows: (readonly IKnownPair[])[] | null = recalledSource?.measured.searches?.size
      ? []
      : null;
    for (let i: number = 0; i < all.length; ++i) {
      const pair: IPair = all[i]!;
      const { a, b, law } = pair;
      // Ask the recalled proof first on this interval so unchanged links skip the box bound.
      if (recalledRead !== null) {
        const previous = recalledRead(a, b, law, time);
        if (previous && "whole" in previous) {
          if (previous.independent && law.type !== "inside" && recalledSource === props.last) {
            const bound = previous.whole[0];
            if (
              bound?.answer === "clear" &&
              bound.least !== null &&
              bound.least > 0 &&
              bound.least > law.gap
            ) {
              add(pair, clear(bound.least));
              continue;
            }
          }
          if (recalledRows !== null) {
            const entry = previous.entry;
            if (entry?.pair === remaining.length) {
              recalledSearch ??= entry.search;
              if (recalledSearch === entry.search) recalledRows.push(previous.whole);
              else recalledRows = null;
            } else recalledRows = null;
          }
        } else recalledRows = null;
      }
      remaining.push(pair);
      if (law.type === "inside") continue;
      recordApart(a.body, a.link);
      recordApart(b.body, b.link);
    }
    if (remaining.length === 0) return;
    // If every remaining pair matches one complete earlier search on this interval
    // with identical rigs and curves on `time`, reuse it directly without running boundApartLinks.
    const unitsOf = (pairs: readonly IPair[]): readonly ISolidUnit[] => {
      const units = new Set<ISolidUnit>();
      for (const { a, b } of pairs) {
        units.add(a);
        units.add(b);
      }
      return [...units];
    };
    let remainingUnits: readonly ISolidUnit[] | undefined;
    let remainingSearch: ReturnType<typeof pairSearch> | undefined;
    const searchForRemaining = (): ReturnType<typeof pairSearch> => {
      if (remainingSearch === undefined) {
        remainingUnits = unitsOf(remaining);
        remainingSearch = pairSearch(motion, time, remaining.length, remainingUnits.map(({ body }) => body));
      }
      return remainingSearch;
    };
    if (
      recalledRows !== null &&
      recalledSearch !== undefined &&
      recalledRows.length === remaining.length &&
      recalledSearch.size === remaining.length
    ) {
      const search = searchForRemaining();
      if (search && samePairSearch(recalledSearch, search, time)) {
        for (const [index, row] of recalledRows.entries())
          for (const [position, one] of row.entries())
            add(remaining[index]!, one, time, row.length, position, search, index);
        return;
      }
    }
    if (recall(remaining, 1, searchForRemaining)) return;
    const distance: ReturnType<typeof boundApartLinks> | null = apartLinks.size > 0
      ? boundApartLinks(motion, apartLinks, time, solidCache, work)
      : null;
    const asked: IPair[] = [];
    for (const pair of remaining) {
      const { a, b, law } = pair;
      // `boundApartLinks` returns 0 on AABB overlap or missing links, so only strictly positive separation proves clearance.
      const least: number = law.type === "inside" || distance === null
        ? 0
        : distance(a.body, a.link, b.body, b.link);
      if (least <= 0 || least <= law.gap) {
        asked.push(pair);
        continue;
      }
      add(pair, clear(least));
    }
    if (asked.length === 0) return;
    // Filtering preserves order. If no pair dropped out, the failed
    // recall already collected the exact placement slots.
    const near = asked.length === remaining.length && remainingUnits !== undefined
      ? remainingUnits
      : unitsOf(asked);
    const search = asked.length === remaining.length && remainingSearch !== undefined
      ? remainingSearch
      : pairSearch(motion, time, asked.length, near.map(({ body }) => body));
    if (search && asked.length !== remaining.length && recall(asked, 0, () => search)) return;
    const numbers: ReadonlyMap<ISolidUnit, number> = new Map(
      near.map((unit, number) => [unit, number]),
    );
    work?.debit("operations", near.length);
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
        }, time, 1, 0, null, 0, [placed.missing[a] ?? null, placed.missing[b] ?? null]);
        continue;
      }
      known.push(pair);
      whole.push({ a, b, law: pair.law });
    }
    for (
      const [index, proven] of
      provePlaced(placed, whole, time, staging.staging.tolerance.time, findings, work).entries()
    ) {
      const pair: IPair = known[index]!;
      if (proven.breaches.length === 0 && proven.open.length === 0)
        add(pair, clear(proven.least), time, 1, 0, search, index);
      else {
        const misses: readonly IKnownPair[] = missesOf(proven);
        for (const [position, one] of misses.entries())
          add(pair, one, time, misses.length, position, search, index);
      }
    }

    // Test each complete search separately. A different companion can
    // change both the cuts and the budget available to an unchanged pair.
    function recall(
      pairs: readonly IPair[],
      first: number,
      current: () => ReturnType<typeof pairSearch>,
    ): boolean {
      for (let i = first; i < history.length; ++i) {
        const source = history[i]!;
        if (!source.last.measured.searches?.size) continue;
        const read = source.reader();
        const rows: (readonly IKnownPair[])[] = [];
        work?.debit("dependencies", pairs.length);
        let previous: AutoMovieKinematicsClearanceMeasuring.IPairSearch | undefined;
        for (const [index, { a, b, law }] of pairs.entries()) {
          const candidate = read(a, b, law, time);
          if (!candidate || !("whole" in candidate) || candidate.entry?.pair !== index) break;
          previous ??= candidate.entry.search;
          if (previous !== candidate.entry.search || previous.size !== pairs.length) break;
          rows.push(candidate.whole);
        }
        if (rows.length !== pairs.length) continue;
        const search = current();
        if (!search || !samePairSearch(previous, search, time)) continue;
        for (const [index, row] of rows.entries())
          for (const [position, one] of row.entries())
            add(pairs[index]!, one, time, row.length, position, search, index);
        return true;
      }
      return false;
    }
  }
}

/** Two units with what they have to keep. */
interface IPair {
  readonly a: ISolidUnit;
  readonly b: ISolidUnit;
  readonly law: IPairLaw;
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
