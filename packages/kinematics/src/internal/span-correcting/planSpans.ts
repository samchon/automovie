import type {
  IAutoMovieResolvedSpan,
  IAutoMovieStagingReportRound,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { distinctSeconds } from "../curve-writing/distinctSeconds";
import { isOneSecond } from "../curve-writing/isOneSecond";
import type { ITarget } from "../target-solving/ITarget";
import type { ISpanWork } from "./ISpanWork";
import { SPAN_GROWTHS } from "./SPAN_GROWTHS";
import { coversSpan } from "./coversSpan";
import { halveSpan } from "./halveSpan";
import { isUnstated } from "./isUnstated";
import { sharesUnknown } from "./sharesUnknown";
import { uniteSpans } from "./uniteSpans";

/**
 * Choose the next solves from what a check has found.
 *
 * Where a span is known its correction gets more seconds between the solved ones. A span
 * that is new or has grown is solved again as a whole, united with every one that it touches.
 * One that stays as it is comes back as the same object, so the caller sees which ones need
 * work.
 *
 * Only a span that makes an older one larger counts as growth. One that touches none begins
 * a work of its own. One that lies in a span which an earlier round has found begins as that
 * one, so no growth is found twice.
 *
 * @param mayGrow Whether an older span may still grow. If not, what would make it larger is
 *   told and left out, and all else goes on.
 * @param ids The bodies of the staging by their numbers.
 * @param known Larger spans that earlier rounds have found.
 * @param targets Declared poses that can coincide with a worst second.
 * @param tolerance What a place and a turn may miss, which tells how finely a time is divided.
 * @param cornersOf Seconds within a time that go around the corners of what a missed statement ties.
 * @param apartOf The least time between two solved seconds of a span. Absent, there is none.
 * @param releases The return to the free drive by generated contact goal.
 */
export function planSpans(
  works: readonly ISpanWork[],
  spans: readonly IAutoMovieResolvedSpan[],
  { violations }: AutoMovieKinematicsBaseChecking.IChecked,
  mayGrow: boolean,
  ids: readonly string[],
  known: readonly IAutoMovieResolvedSpan[] = [],
  targets: readonly Pick<ITarget, "second" | "statements">[] = [],
  tolerance?: Pick<IAutoMovieTolerance, "distance" | "angle"> & {
    readonly time?: number;
  },
  cornersOf?: Parameters<typeof halveSpan>[4],
  splits?: Parameters<typeof halveSpan>[5],
  apartOf?: (span: IAutoMovieResolvedSpan) => number,
  releases?: ReadonlyMap<number, number>,
): IPlan {
  const timeTolerance: number | undefined = tolerance?.time;
  const older: readonly IAutoMovieResolvedSpan[] = works.map(
    ({ span }) => span,
  );
  const found: Map<ISpanWork, Set<number>> = new Map();
  const missing = new Map<IAutoMovieResolvedSpan, Set<number>>();
  const news: IAutoMovieResolvedSpan[] = [];
  const ended: IAutoMovieStagingReportRound[] = [];
  let grown: boolean = false;
  for (const span of spans) {
    if (span.violations.length > 0 && span.violations.every((index) => {
      const violation = violations[index]!;
      const of = violation.of;
      if (of.type !== "limit" || of.field !== "speed") return false;
      return works.some((work) => work.unreachable?.some((one) =>
        !one.ambiguous && one.start <= violation.worst && violation.worst <= one.end &&
        ids[one.body] === of.body && one.part === of.part));
    })) {
      ended.push({
        work: "refinement",
        bodies: Array.from(new Set(span.unknowns.map(({ body }) => ids[body]!))),
        interval: span.violated,
        rounds: 0,
        remains: violations[span.violations[0]!]!.remains,
      });
      continue;
    }
    let held: ISpanWork | undefined = works.find((work) => coversSpan(work.span, span));
    if (!held && !mayGrow) {
      // The fade outside the miss can change with the measured curve. When
      // all required places still fit, subdivide the existing correction in
      // its own window without widening it or spending another growth.
      const inside = { ...span, interval: span.violated };
      held = works.find(({ span: prior }) => {
        const { start, end } = prior.interval;
        return coversSpan(prior, inside) && span.seconds.every((at) => start <= at && at <= end) &&
          !span.bends?.some(({ second }) => second < start || second > end);
      });
    }
    if (held !== undefined) {
      // The correction can already cover a contact whose boundary only
      // now enters the violated interval. Keep that second exactly. A lone
      // worst second without a target moves as the correction improves.
      for (const second of isUnstated(span, targets) ? [] : span.seconds) {
        const isKnown = (one: number): boolean => isOneSecond(one, second);
        // A second that the last solve left out has no pose, so a miss there asks for one.
        if ((held.span.seconds.some(isKnown) && !held.omitted?.some(isKnown)) ||
          (held.between.some(isKnown) && !held.unjoined?.some(isKnown)))
          continue;
        const required = missing.get(held.span) ?? new Set<number>();
        required.add(second);
        missing.set(held.span, required);
      }
      let indices = found.get(held);
      if (indices === undefined) {
        indices = new Set<number>();
        found.set(held, indices);
      }
      for (const index of span.violations) indices.add(index);
      continue;
    }
    const own: readonly IAutoMovieResolvedSpan[] = [span, ...known.filter((
      one,
    ) => coversSpan(one, span))].map(
      (one) => ({
        ...one,
        violations: new Int32Array(0),
      }),
    );
    // Earlier corrections are already disjoint. Only one direct contact
    // with their union is needed to establish growth.
    const widens = older.length !== 0 && uniteSpans(own).some((extent) => older.some((
      one,
    ) =>
      one.interval.start <= extent.interval.end && extent.interval.start <= one.interval.end &&
      sharesUnknown(one.unknowns, extent.unknowns),
    ));
    if (widens && !mayGrow) {
      ended.push({
        work: "refinement",
        bodies: Array.from(new Set(span.unknowns.map(({ body }) => ids[body]!))),
        interval: span.violated,
        rounds: SPAN_GROWTHS,
        // Distances and angles have no common order, so the miss that comes first is named.
        remains: violations[span.violations[0]!]!.remains,
      });
      continue;
    }
    grown ||= widens;
    news.push(...own);
  }

  const prepared = new Map<IAutoMovieResolvedSpan, ReturnType<typeof halveSpan>>();
  for (const work of works) {
    const required = missing.get(work.span);
    if (required === undefined) {
      prepared.set(
        work.span,
        halveSpan(
          work,
          Array.from(found.get(work) ?? [], (number) => violations[number]!),
          ids,
          tolerance,
          cornersOf,
          splits,
          apartOf?.(work.span),
          releases,
        ),
      );
      continue;
    }
    // Refit under the new targets before choosing another subdivision.
    // Keep declared discontinuities distinct while dropping generated interior
    // seconds that fall within the staging time tolerance of a required boundary.
    const span = {
      ...work.span,
      seconds: Float64Array.from(distinctSeconds([...work.span.seconds, ...required])),
    };
    const between: readonly number[] = (timeTolerance !== undefined || work.unjoined?.length) && work.between.length > 0
      ? work.between.filter(
          (one) => !span.seconds.some((declared) => isOneSecond(one, declared, timeTolerance)),
        )
      : work.between;
    // What is now required is no longer left to the other seconds.
    const isOpen = (one: number): boolean => !Array.from(required).some((second) => isOneSecond(one, second));
    prepared.set(span, {
      work: {
        ...work,
        span,
        between,
        unjoined: undefined,
        failedFolds: undefined,
        under: null,
        ...(work.spared && { spared: work.spared.filter(isOpen) }),
        ...(work.omitted && { omitted: work.omitted.filter(isOpen) }),
      },
      ended: [],
    });
  }
  // A united span keeps every second of its members. Their worst seconds move with the correction.
  const former: readonly number[] = [...new Set([
    ...news.map(({ worst }) => worst),
    ...works.flatMap(({ span, spared = [] }) => [span.worst, ...spared]),
  ])];
  const next: readonly ISpanWork[] = uniteSpans([...news, ...prepared.keys()]).map((
    span,
  ): ISpanWork => {
    const halving: ReturnType<typeof halveSpan> | undefined = prepared.get(span);
    if (halving === undefined) {
      const spared: readonly number[] = former.filter((second) =>
        second !== span.worst && span.seconds.includes(second)).sort((a, b) => a - b);
      return {
        span, between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
        ...(spared.length > 0 && { spared }),
      };
    }
    ended.push(...halving.ended);
    return halving.work;
  });
  return {
    works: next.every((work) => works.includes(work)) ? null : next,
    grown,
    ended,
  };
}

/** What is done next. */
interface IPlan {
  /** All spans of the step, or `null` when no further solve would help. */
  readonly works: readonly ISpanWork[] | null;

  /** Whether an older span has grown, so that its count goes up. */
  readonly grown: boolean;

  /** What is still missed and stays, because its work stopped at its number of rounds. */
  readonly ended: readonly IAutoMovieStagingReportRound[];
}
