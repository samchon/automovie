import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsWorkSharing } from "../../services/AutoMovieKinematicsWorkSharing";
import { carrySolution } from "../least-work/carrySolution";
import { indexPiecesByBody } from "../least-work/indexPiecesByBody";
import { prepareImages } from "../least-work/prepareImages";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import type { ISwing } from "./ISwing";
import { coversSpan } from "./coversSpan";

/**
 * Give each span that repeats another one the answer of that one, moved to its own time, place
 * and side.
 *
 * Only an answer that has met all it was asked is taken over, so nothing that a solve would tell
 * is lost. A span that moves something which has to keep away from another thing in its time is solved
 * by itself, because what stands near is not compared. The next check looks at every copy like at a
 * solve, and one that needs another second than its source is solved as a whole.
 *
 * @param start The movement without the corrections of these spans.
 * @param works The spans of a round. Those that were solved before stand among them.
 * @param found What the check has found, which says why each of them is solved.
 * @param targets Targets carrying findings need their own answer at their second.
 * @returns A function that takes the number of a span and the works as far as they are solved, and
 *   gives the work of that span, or `null` when it has to be solved.
 */
export function sharedSolves(
  { staging, schedule, reads }: Pick<ITimed, "staging" | "schedule" | "reads">,
  start: Pick<IMovement, "pieces" | "gaps">,
  works: readonly ISpanWork[],
  { spans: asking, violations }: Pick<AutoMovieKinematicsBaseChecking.IChecked, "spans" | "violations">,
  targets: readonly Pick<IPosedTarget, "second" | "reported">[] = [],
): (number: number, solved: readonly ISpanWork[]) => ISpanWork | null {
  if (works.length < 2) return () => null;
  const { pieces, gaps = [] } = start;
  const held: Map<number, IAutoMovieResolvedPieces[]> = new Map();
  if (gaps.length)
    for (const piece of pieces) {
      if (piece.holder < 0) continue;
      const group = held.get(piece.body);
      if (group) group.push(piece);
      else held.set(piece.body, [piece]);
    }
  const reported = new Set(targets.flatMap((target) => target.reported ? [target.second] : []));
  const keepsAway: readonly boolean[] = works.map((work) => hasHistory(work) ||
    (reported.size > 0 && (work.span.seconds.some((second) => reported.has(second)) ||
      work.between.some((second) => reported.has(second)))) || gaps.some((
    { a, b, interval },
  ) =>
    interval.start <= work.span.interval.end && work.span.interval.start <= interval.end &&
    [a, b].some(({ body }) => isMovedBy(work.span, body, held))));
  if (keepsAway.filter((one) => !one).length < 2) return () => null;
  // A plan leaves out why a span is solved, and what counts beside its curves hangs on that.
  const spans: readonly IAutoMovieResolvedSpan[] = works.map(({ span }) => ({
    ...span,
    violations: Int32Array.from(new Set(asking.filter((one) => coversSpan(span, one)).flatMap((
      one,
    ) => Array.from(one.violations)))).sort(),
  }));
  const shared: ReturnType<typeof AutoMovieKinematicsWorkSharing.share> = AutoMovieKinematicsWorkSharing.share(
    { staging, schedule, reads, violations, spans, pieces },
  );
  if (!shared.success) return () => null;

  let images: ReturnType<typeof prepareImages> | undefined;
  let byBody: ReturnType<typeof indexPiecesByBody> | undefined;
  return (number, solved) => {
    const copy: AutoMovieKinematicsWorkSharing.ISource = shared.value[number]!;
    if (copy.type === "own" || keepsAway[number]! || keepsAway[copy.span]!)
      return null;
    const source: ISpanWork = solved[copy.span]!;
    const work: ISpanWork = works[number]!;
    const first: number = source.span.interval.start;
    const secondOf = (second: number): number => work.span.interval.start +
      copy.pace * (second -
      first);
    const isAlike: boolean =
      Object.is(secondOf(first), work.span.interval.start) &&
      Object.is(secondOf(source.span.interval.end), work.span.interval.end) &&
      source.span.seconds.length === work.span.seconds.length &&
      source.span.seconds.every((second, index) => Object.is(secondOf(second), work.span.seconds[index])) &&
      source.between.length === work.between.length &&
      source.between.every((second, index) => {
        const other = work.between[index]!;
        return Object.is(secondOf(second), other) &&
          Object.is(first + (other - work.span.interval.start) / copy.pace, second);
      });
    // A source that left a second out has no pose there, so another span cannot take its seconds for solved.
    if (!isAlike || source.omitted?.length || source.unjoined?.length || source.under?.length ||
      source.failedFolds?.length || source.unreachable?.length ||
      source.findings.length > 0 || !source.knots.every(isMet))
      return null;
    for (const { body, freedom, second, knot } of source.swings) {
      const image = copy.bodies.find(({ of }) => of === body);
      if (!image || (typeof freedom === "number" && !image.from.includes(freedom)))
        return null;
      for (const time of [second, knot])
        if (!Object.is(first + (secondOf(time) - work.span.interval.start) / copy.pace, time))
          return null;
    }
    const carried: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = carrySolution(
      {
        staging,
        spans,
        pieces,
        span: number,
        copy,
        corrections: source.corrections,
      },
      images ??= prepareImages(),
      byBody ??= indexPiecesByBody(pieces),
    );
    if (!carried.success) return null;
    return {
      ...work,
      knots: [...work.span.seconds, ...work.between]
        .sort((a, b) => a - b)
        .map((second): ISolvedKnot => ({ second, pose: { bodies: [] }, asked: [], parts: [] })),
      corrections: carried.value,
      swings: source.swings.flatMap((swing): readonly ISwing[] => {
        const image: AutoMovieKinematicsWorkSharing.IImage | undefined = copy.bodies.find((
          { of },
        ) => of === swing.body);
        if (image === undefined) return [];
        const { freedom } = swing;
        return [{
          ...swing,
          body: image.body,
          freedom: typeof freedom === "number" ? image.to[image.from.indexOf(freedom)]! : freedom,
          second: secondOf(swing.second),
          knot: secondOf(swing.knot),
        }];
      }),
      findings: [],
      under: null,
      copied: true,
    };
  };
}

/**
 * The shared problem describes the original movement. A refinement also
 * reads its previous trials and how earlier subdivisions were selected.
 */
function hasHistory(work: ISpanWork): boolean {
  return work.under !== null || work.copied === true || work.jointLimited === true ||
    work.acceleration !== undefined || work.knots.length > 0 || work.corrections.length > 0 ||
    work.swings.length > 0 || work.findings.length > 0 || work.halved.length > 0 ||
    !!(work.unjoined?.length || work.failedFolds?.length || work.unreachable?.length ||
      work.rateGaps?.length || work.missedBoth?.size || work.foldRuns?.length || work.rateLimits?.length);
}

/** Whether a span opens a body, or one that carries it in the time of the span. */
function isMovedBy(
  { unknowns, interval }: IAutoMovieResolvedSpan,
  body: number,
  held: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]>,
): boolean {
  const reached: Set<number> = new Set([body]);
  for (const one of reached) {
    if (unknowns.some((unknown) => unknown.body === one)) return true;
    for (const piece of held.get(one) ?? [])
      if (
        piece.interval.start <= interval.end &&
        interval.start <= piece.interval.end
      )
        reached.add(piece.holder);
  }
  return false;
}

/** Whether a solve has met all that it was asked. */
function isMet({ parts }: ISolvedKnot): boolean {
  return parts.every(
    ({ answers, stopped }) =>
      stopped !== "rounds" &&
      answers.every(({ outcome }) => outcome.type === "met"),
  );
}
