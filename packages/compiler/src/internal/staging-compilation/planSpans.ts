import type { IAutoMovieResolvedSpan, IAutoMovieStagingReportRound } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { ISpanWork } from "./ISpanWork";
import { SPAN_GROWTHS } from "./SPAN_GROWTHS";
import { halveSpan } from "./halveSpan";
import { uniteSpans } from "./uniteSpans";

/** What is done next. */
interface IPlan {
  /** All spans of the step, or `null` when no further solve would help. */
  readonly works: readonly ISpanWork[] | null;

  /** Whether an older span has grown, so that its count goes up. */
  readonly grown: boolean;

  /** What is still missed and stays, because its work stopped at its number of rounds. */
  readonly ended: readonly IAutoMovieStagingReportRound[];
}

/**
 * Choose the next solves from what a check has found.
 *
 * Where a span is known its correction gets more seconds between the solved ones. A span
 * that is new or has grown is solved again as a whole, united with every one that it touches.
 * One that stays as it is comes back as the same object, so the caller sees which ones need
 * work.
 *
 * Only a span that makes an older one larger counts as growth. One that touches none begins
 * a work of its own.
 *
 * @param mayGrow Whether an older span may still grow. If not, what would make it larger is
 *   told and left out, and all else goes on.
 * @param ids The bodies of the staging by their numbers.
 */
export function planSpans(
  works: readonly ISpanWork[],
  spans: readonly IAutoMovieResolvedSpan[],
  { violations }: AutoMovieKinematicsBaseChecking.IChecked,
  mayGrow: boolean,
  ids: readonly string[],
): IPlan {
  const older: readonly IAutoMovieResolvedSpan[] = works.map(({ span }) => span);
  const found: Map<ISpanWork, Set<number>> = new Map();
  const news: IAutoMovieResolvedSpan[] = [];
  const ended: IAutoMovieStagingReportRound[] = [];
  let grown: boolean = false;
  for (const span of spans) {
    const known: ISpanWork | undefined = works.find((work) => covers(work.span, span));
    if (known !== undefined) {
      found.set(known, new Set([...(found.get(known) ?? []), ...span.violations]));
      continue;
    }
    const widens: boolean = uniteSpans([span, ...older]).length <= older.length;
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
    news.push({ ...span, violations: new Int32Array(0) });
  }

  const halvings: ReadonlyMap<IAutoMovieResolvedSpan, ReturnType<typeof halveSpan>> = new Map(
    works.map((work) => [
      work.span,
      halveSpan(work, Array.from(found.get(work) ?? [], (number) => violations[number]!), ids),
    ]),
  );
  // One that is solved again as a whole begins without what it has halved.
  const next: readonly ISpanWork[] = uniteSpans([...news, ...older]).map((span): ISpanWork => {
    const halving: ReturnType<typeof halveSpan> | undefined = halvings.get(span);
    if (halving === undefined) return { span, between: [], knots: [], corrections: [], halved: [], under: null };
    ended.push(...halving.ended);
    return halving.work;
  });
  return { works: next.every((work) => works.includes(work)) ? null : next, grown, ended };
}

function covers(outer: IAutoMovieResolvedSpan, inner: IAutoMovieResolvedSpan): boolean {
  return (
    outer.interval.start <= inner.interval.start &&
    inner.interval.end <= outer.interval.end &&
    inner.statements.every((statement) => outer.statements.includes(statement)) &&
    inner.unknowns.every((unknown) =>
      outer.unknowns.some(
        (other) =>
          other.body === unknown.body &&
          (other.root || !unknown.root) &&
          unknown.coordinates.every((coordinate) => other.coordinates.includes(coordinate)),
      ),
    )
  );
}
