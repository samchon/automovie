import type { IAutoMovieResolvedPieces, IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { IPosedTarget } from "./IPosedTarget";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import type { ITimed } from "./ITimed";
import { isSamePose } from "./isSamePose";
import { joinSpan } from "./joinSpan";
import { placeMasses } from "./placeMasses";
import { playMovement } from "./playMovement";
import { readPose } from "./readPose";
import { solveSecond } from "./solveSecond";
import { statementInterval } from "./statementInterval";

/**
 * Solve the seconds of one span and join them to its correction.
 *
 * The targets come first, each near the movement that is there without this span, so no
 * target depends on another one. A second between them begins at the movement with the
 * correction that the targets give. From the bare movement it would fall back there and
 * squeeze the correction to nothing.
 *
 * A pose that a wish has already got is no second question. Where the movement goes through
 * it, it is taken as it is, and where a base leads elsewhere the solve begins at it. It knew
 * nothing of a mass that was moved behind it, so where one has a place it is asked again.
 *
 * @param below The movement with every other correction and without this one.
 * @param targets The poses that were solved to lead the movement.
 */
export function solveSpan(
  timed: ITimed,
  below: IMovement,
  work: ISpanWork,
  targets: readonly IPosedTarget[],
): IAutoMovieStagingResult<ISpanWork> {
  const { passes, staging, schedule } = timed;
  const { span } = work;
  const knots: ISolvedKnot[] = [];
  const solve = (
    seconds: readonly number[],
    movement: IMovement,
  ): IAutoMovieStagingResult<null> => {
    const { pieces } = movement;
    for (const second of seconds) {
      const masses: ReturnType<typeof placeMasses> = placeMasses(timed, movement, second);
      if (!masses.success) return masses;
      const target: IPosedTarget | undefined = targets.find((one) => one.second === second);
      if (target !== undefined && masses.value.length === 0) {
        const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
          passes,
          staging,
          pieces,
          bodies: target.knot.pose.bodies.map(({ body }) => body),
          second,
          side: second === schedule.seconds[1] ? "left" : "right",
        });
        if (!there.success) return there;
        const isAnswered: boolean = span.statements.every((statement) =>
          target.knot.asked.some((part) => part.statements.includes(statement)) || !holdsAt(statement, second),
        );
        if (isAnswered && isSamePose(staging, target.knot.pose, there.value)) {
          knots.push({ ...target.knot, pose: there.value });
          continue;
        }
      }
      const knot: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
        unit: `${staging.staging.id}/${second}`,
        second,
        pieces,
        open: span.unknowns,
        stated: () => true,
        solved: knots,
        masses: masses.value,
        ...(target === undefined ? {} : { guess: target.knot.pose }),
      });
      if (!knot.success) return knot;
      knots.push(knot.value);
    }
    return { success: true, value: null };
  };
  const join = (): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> => joinSpan(timed, span, below.pieces, knots);

  const first: IAutoMovieStagingResult<null> = solve([...span.seconds], below);
  if (!first.success) return first;
  let corrections: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = join();
  if (!corrections.success) return corrections;
  if (work.between.length > 0) {
    const grown: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...below,
      corrections: [...below.corrections, ...corrections.value],
    });
    if (!grown.success) return grown;
    const others: IAutoMovieStagingResult<null> = solve(work.between, grown.value);
    if (!others.success) return others;
    corrections = join();
    if (!corrections.success) return corrections;
  }
  return {
    success: true,
    value: { ...work, knots: knots.sort((a, b) => a.second - b.second), corrections: corrections.value },
  };

  function holdsAt(statement: number, second: number): boolean {
    const { start, end } = statementInterval(staging, schedule.seconds, statement);
    return start <= second && second <= end;
  }
}
