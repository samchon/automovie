import type {
  IAutoMovieResolvedSpan,
  IAutoMovieStagingReportRound,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ISpanWork } from "./ISpanWork";
import { SPAN_GROWTHS } from "./SPAN_GROWTHS";
import { coversSpan } from "./coversSpan";
import { halveSpan } from "./halveSpan";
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
 */
export function planSpans(
  works: readonly ISpanWork[],
  spans: readonly IAutoMovieResolvedSpan[],
  { violations, answers }: AutoMovieKinematicsBaseChecking.IChecked,
  mayGrow: boolean,
  ids: readonly string[],
  known: readonly IAutoMovieResolvedSpan[] = [],
): IPlan {
  const weights: Map<AutoMovieKinematicsBaseChecking.IViolation, number> = new Map();
  for (const list of [answers.requirements, answers.supports, answers.clearances])
    for (const answer of list)
      for (const miss of answer.violations)
        weights.set(miss, miss.weight);
  const weightOf = (
    violation: AutoMovieKinematicsBaseChecking.IViolation,
  ): number => weights.get(violation) ?? violation.remains.value;
  const older: readonly IAutoMovieResolvedSpan[] = works.map(
    ({ span }) => span,
  );
  const found: Map<ISpanWork, Set<number>> = new Map();
  const news: IAutoMovieResolvedSpan[] = [];
  const ended: IAutoMovieStagingReportRound[] = [];
  let grown: boolean = false;
  for (const span of spans) {
    const held: ISpanWork | undefined = works.find((work) =>
      coversSpan(work.span, span),
    );
    if (held !== undefined) {
      found.set(
        held,
        new Set([...(found.get(held) ?? []), ...span.violations]),
      );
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
    const widens: boolean = uniteSpans([...own, ...older]).length <=
      older.length;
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

  const halvings: ReadonlyMap<IAutoMovieResolvedSpan, ReturnType<typeof halveSpan>> = new Map(
    works.map((work) => [
      work.span,
      halveSpan(
        work,
        Array.from(found.get(work) ?? [], (number) => violations[number]!),
        ids,
        weightOf,
      ),
    ]),
  );
  // Preserve prior halving history across span merges so growing spans cannot restart halvings infinitely.
  const next: readonly ISpanWork[] = uniteSpans([...news, ...older]).map((
    span,
  ): ISpanWork => {
    const halving: ReturnType<typeof halveSpan> | undefined = halvings.get(span);
    if (halving === undefined) {
      const priorHalved = works
        .filter((work) => coversSpan(span, work.span))
        .flatMap((work) => work.halved);
      return { span, between: [], knots: [], corrections: [], swings: [], findings: [], halved: priorHalved, under: null };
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
