import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { IPosedTarget } from "./IPosedTarget";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { IStated } from "./IStated";
import type { ITarget } from "./ITarget";
import type { ITimed } from "./ITimed";
import { basesAt } from "./basesAt";
import { basesUntil } from "./basesUntil";
import { nearTarget } from "./nearTarget";
import { overTarget } from "./overTarget";
import { solveSecond } from "./solveSecond";
import { statedBy } from "./statedBy";
import { wishedValue } from "./wishedValue";
import { wishesAt } from "./wishesAt";

/**
 * Solve the pose of one target, or answer `null` when nothing of it is open.
 *
 * What an inner point already does between two targets of its own stays as it is. Only when
 * the outer one misses with that is it asked once more with everything open, from the pose
 * that missed. The inner point then goes through this pose as well.
 *
 * What is added to a freedom that the solve began at its rest or at a wished value is not in the
 * answer. So the answer is solved once more with it on top, and without a pull to the rest. The rows
 * take back what would move a contact or a wish, and the rest of the addition stays. A target costs
 * three solves at most.
 *
 * @param movement The movement with the ways of all targets of the passes before.
 * @param posed Those targets.
 * @param solved Every pose that is known, with those of the same pass, for what a statement
 *   reads at another second.
 */
export function poseTarget(
  timed: ITimed,
  { pieces, added }: Pick<IMovement, "pieces" | "added">,
  target: ITarget,
  posed: readonly IPosedTarget[],
  solved: readonly ISolvedKnot[],
): IAutoMovieStagingResult<IPosedTarget | null> {
  const { staging, schedule } = timed;
  const { second, statements, open } = target;
  const stated: IStated = statedBy(staging, basesAt(staging, schedule.seconds, second));
  const known: IStated = statedBy(staging, basesUntil(staging, schedule.seconds, second));
  const isLaid = (one: IPosedTarget, body: number, coordinate: number): boolean =>
    one.laid.some((unknown) => unknown.body === body && unknown.coordinates.includes(coordinate));
  const free: readonly IAutoMovieResolvedPart.IUnknown[] = open.map((unknown) => ({
    ...unknown,
    coordinates: unknown.coordinates.filter(
      (coordinate) =>
        !posed.some((one) => one.second < second && isLaid(one, unknown.body, coordinate)) ||
        !posed.some((one) => one.second > second && isLaid(one, unknown.body, coordinate)),
    ),
  }));

  const solve = (
    unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
    missed: ISolvedKnot | null,
  ): IAutoMovieStagingResult<ISolvedKnot> => {
    const near: ReturnType<typeof nearTarget> = nearTarget(timed, pieces, { ...target, open: unknowns }, stated, known);
    if (!near.success) return near;
    return solveSecond(timed, {
      unit: `${staging.staging.id}/${second}/target`,
      second,
      pieces,
      open: unknowns,
      stated: known,
      solved,
      needed: statements,
      near: near.value,
      ...(missed === null ? {} : { guess: missed.pose }),
    });
  };
  let knot: IAutoMovieStagingResult<ISolvedKnot> = solve(free, null);
  if (!knot.success) return knot;
  const isWhole: boolean = free.every(({ coordinates }, index) => coordinates.length === open[index]!.coordinates.length);
  let asked: readonly IAutoMovieResolvedPart.IUnknown[] = free;
  if (!isWhole && isMissed(knot.value, statements)) {
    asked = open;
    knot = solve(open, knot.value);
    if (!knot.success) return knot;
  }
  const wishes: readonly IAutoMovieResolvedStatement[] = wishesAt(staging, schedule.seconds, second);
  const over: IAutoMovieResolvedPose | null = overTarget({
    added,
    knot: knot.value,
    open: asked,
    carried: (body, freedom) =>
      freedom === "root" ||
      stated(body, freedom) ||
      (known(body, freedom) && wishedValue(wishes, schedule.seconds, second, body, freedom) === null),
  });
  if (over !== null) {
    knot = solveSecond(timed, {
      unit: `${staging.staging.id}/${second}/target/over`,
      second,
      pieces,
      open: asked,
      stated: () => true,
      solved,
      needed: statements,
      near: over,
    });
    if (!knot.success) return knot;
  }

  const laid: readonly IAutoMovieResolvedPart.IUnknown[] = knot.value.asked
    .filter((part) => part.statements.some((statement) => statements.includes(statement)))
    .flatMap((part) => part.unknowns)
    .map(({ body, root, coordinates }) => ({
      body,
      root: root && target.roots.includes(body),
      coordinates: coordinates.filter((coordinate) => !stated(body, coordinate)),
    }))
    .filter(({ root, coordinates }) => root || coordinates.length > 0);
  return { success: true, value: laid.length === 0 ? null : { ...target, knot: knot.value, laid } };
}

function isMissed({ parts }: ISolvedKnot, statements: readonly number[]): boolean {
  return parts.some(({ answers }) =>
    answers.some(({ statement, outcome }) => statements.includes(statement) && outcome.type !== "met"),
  );
}
