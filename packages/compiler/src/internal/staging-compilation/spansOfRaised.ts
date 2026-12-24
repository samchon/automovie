import type {
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedViolation,
} from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { IMovedFrame } from "./IMovedFrame";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import { worsenedMisses } from "./worsenedMisses";

/**
 * Choose the spans that additions on frames ask for, out of all that a check has found.
 *
 * What the settled movement has missed already was tried before, and no addition mends it. So only
 * what is worse than there counts: the frames that are not yet where the additions want them, and
 * what their correction has broken.
 *
 * Where a stronger wish or limit stands against an addition at a solved second beside a miss, that
 * miss is the answer. No second between would take it away.
 *
 * @param settled What the check of the movement without them has answered.
 * @param works What was solved for them until now.
 */
export function spansOfRaised(
  { spans, violations, answers }: Pick<AutoMovieKinematicsBaseChecking.IChecked, "spans" | "violations" | "answers">,
  settled: AutoMovieKinematicsBaseChecking.IAnswers,
  moved: readonly IMovedFrame[],
  works: readonly Pick<ISpanWork, "knots">[],
): readonly IAutoMovieResolvedSpan[] {
  const worse: readonly IAutoMovieResolvedViolation[] = worsenedMisses(
    settled,
    answers,
  );
  const isOpen = (one: IAutoMovieResolvedViolation): boolean =>
    worse.some(
      ({ statement, worst, interval: { start, end }, remains }) =>
        statement === one.statement && worst === one.worst && remains.value === one.remains.value && start === one.interval.start && end === one.interval.end,
    ) && !isTaken(one);
  return spans.flatMap((span): readonly IAutoMovieResolvedSpan[] => {
    const own: Int32Array = span.violations.filter((number) =>
      isOpen(violations[number]!),
    );
    return own.length === 0 ? [] : [{ ...span, violations: own }];
  });

  /** Whether something stronger holds the frames of an addition back beside its miss. */
  function isTaken({ statement, worst }: IAutoMovieResolvedViolation): boolean {
    // All additions on one frame are answered under the first of them.
    const same: ReadonlySet<number> = new Set(
      moved.filter(({ targets }) => targets.some((one) => one.statement === statement)).flatMap(
        ({ targets }) => targets.map((one) => one.statement),
      ),
    );
    if (same.size === 0) return false;
    const answersOf = ({ parts }: ISolvedKnot) => parts.flatMap((part) =>
      part.answers.filter((answer) => same.has(answer.statement)),
    );
    const knots: readonly ISolvedKnot[] = works
      .flatMap((work) => work.knots)
      .filter((knot) => answersOf(knot).length > 0)
      .sort((a, b) => a.second - b.second);
    const beside: readonly (ISolvedKnot | undefined)[] = [
      knots.filter(({ second }) => second <= worst).at(-1),
      knots.find(({ second }) => second >= worst),
    ];
    return beside.some(
      (knot) =>
        knot !== undefined &&
        answersOf(knot).every(({ outcome }) => (outcome.type === "nearest" || outcome.type === "impossible") && outcome.against.length > 0),
    );
  }
}
