import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { IPosedTarget } from "./IPosedTarget";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import type { ITimed } from "./ITimed";
import { fitsMasses } from "./fitsMasses";
import { isEdge } from "./isEdge";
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
 * squeeze the correction to nothing. It reads the targets and no other second between them, so
 * a further one changes none that is solved. While the movement below is the same, only those
 * that are new are solved.
 *
 * A pose that a wish has already got is no second question. Where the movement goes through it and
 * the masses that were moved behind it are borne in it and at their places, it is taken as it is.
 * Otherwise it is asked again. That solve begins at the pose, but its departure counts from where
 * that of the first solve did. From the pose itself each solve would add a departure of its own.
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
  const isSame: boolean =
    work.under !== null &&
    work.under.length === below.corrections.length &&
    work.under.every((one, index) => one === below.corrections[index]);
  const known: readonly ISolvedKnot[] = isSame ? work.knots : [];
  const solve = (
    seconds: readonly number[],
    movement: IMovement,
    firsts: readonly ISolvedKnot[] | null,
  ): IAutoMovieStagingResult<readonly ISolvedKnot[]> => {
    const { pieces } = movement;
    const knots: ISolvedKnot[] = [];
    for (const second of seconds) {
      const stands: ISolvedKnot | undefined = known.find((knot) => knot.second === second);
      if (stands !== undefined) {
        knots.push(stands);
        continue;
      }
      const masses: ReturnType<typeof placeMasses> = placeMasses(timed, movement, second);
      if (!masses.success) return masses;
      const target: IPosedTarget | undefined = targets.find((one) => one.second === second);
      let near: IAutoMovieResolvedPose | null = null;
      if (target !== undefined) {
        const side: AutoMovieCompilerSide = second === schedule.seconds[1] ? "left" : "right";
        const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
          passes, staging, pieces, bodies: target.knot.pose.bodies.map(({ body }) => body), second, side,
        });
        if (!there.success) return there;
        const isHeard: boolean =
          masses.value.every(({ edges }) => edges.length === 0) ||
          target.knot.parts.some(({ answers }) => answers.some(isEdge));
        const fits: IAutoMovieStagingResult<boolean> = isHeard
          ? fitsMasses(timed, there.value, masses.value)
          : { success: true, value: false };
        if (!fits.success) return fits;
        const isAnswered: boolean = span.statements.every((statement) =>
          target.knot.asked.some((part) => part.statements.includes(statement)) || !holdsAt(statement, second),
        );
        if (isAnswered && fits.value && isSamePose(staging, target.knot.pose, there.value)) {
          knots.push({ ...target.knot, pose: there.value });
          continue;
        }
        near = nearAgain(target, there.value);
      }
      const knot: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
        unit: `${staging.staging.id}/${second}`,
        second,
        pieces,
        open: span.unknowns,
        stated: (body, freedom) => target === undefined || !isLaid(target, body, freedom) || target.stated(body, freedom),
        solved: firsts ?? knots,
        masses: masses.value,
        ...(target === undefined || near === null ? {} : { guess: target.knot.pose, near }),
      });
      if (!knot.success) return knot;
      knots.push(knot.value);
    }
    return { success: true, value: knots };
  };
  const join = (all: readonly ISolvedKnot[]): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> =>
    joinSpan(timed, span, below.pieces, all);

  const first: IAutoMovieStagingResult<readonly ISolvedKnot[]> = solve([...span.seconds], below, null);
  if (!first.success) return first;
  let knots: readonly ISolvedKnot[] = first.value;
  let corrections: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = join(knots);
  if (!corrections.success) return corrections;
  if (work.between.length > 0) {
    const grown: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...below,
      corrections: [...below.corrections, ...corrections.value],
    });
    if (!grown.success) return grown;
    const others: IAutoMovieStagingResult<readonly ISolvedKnot[]> = solve(work.between, grown.value, first.value);
    if (!others.success) return others;
    knots = [...first.value, ...others.value].sort((a, b) => a.second - b.second);
    corrections = join(knots);
    if (!corrections.success) return corrections;
  }
  return {
    success: true,
    value: { ...work, knots, corrections: corrections.value, under: below.corrections },
  };

  function holdsAt(statement: number, second: number): boolean {
    const { start, end } = statementInterval(staging, schedule.seconds, statement);
    return start <= second && second <= end;
  }
}

/** The movement with what the target gave a value put back to where that solve counted from. */
function nearAgain({ laid, near }: IPosedTarget, there: IAutoMovieResolvedPose): IAutoMovieResolvedPose {
  return {
    bodies: there.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const first: IAutoMovieResolvedPose.IBody | undefined = near.bodies.find(({ body }) => body === one.body);
      if (first === undefined) return one;
      const values: Float64Array = one.values.slice();
      for (const { body, coordinates } of laid)
        if (body === one.body) for (const coordinate of coordinates) values[coordinate] = first.values[coordinate]!;
      return { ...one, values };
    }),
  };
}

function isLaid({ laid }: IPosedTarget, body: number, freedom: "root" | number): boolean {
  return laid.some((one) => one.body === body && freedom !== "root" && one.coordinates.includes(freedom));
}
