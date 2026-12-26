import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IStated } from "../joint-keeping/IStated";
import { statedBy } from "../joint-keeping/statedBy";
import { statedUntil } from "../joint-keeping/statedUntil";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { basesAt } from "../root-carrying/basesAt";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { nameSecond } from "../staging-opening/nameSecond";
import type { IPosedTarget } from "./IPosedTarget";
import type { ITarget } from "./ITarget";
import { nearTarget } from "./nearTarget";
import { overTarget } from "./overTarget";
import { solveSecond } from "./solveSecond";
import { turnGoals } from "./turnGoals";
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
 * The whole turns that a goal states come last. They move no frame, so the pose stays solved.
 *
 * @param movement The movement with the ways of all targets of the passes before.
 * @param posed Those targets.
 * @param solved Every pose that is known, with those of the same pass, for what a statement
 *   reads at another second.
 * @param masses What the contacts bear at this second, and where the masses have to be.
 */
export function poseTarget(
  timed: ITimed,
  { pieces, added }: Pick<IMovement, "pieces" | "added">,
  target: ITarget,
  posed: readonly IPosedTarget[],
  solved: readonly ISolvedKnot[],
  masses: readonly AutoMovieKinematicsPoseSolve.IMassPlace[],
): IAutoMovieStagingResult<IPosedTarget | null> {
  const { staging, schedule } = timed;
  const { second, statements, open } = target;
  const unit: string = `${staging.staging.id}/${nameSecond(timed, second)}/target`;
  const stated: IStated = statedBy(
    staging,
    basesAt(staging, schedule.seconds, second),
  );
  const known: IStated = statedUntil(timed, second);
  const isLaid = (
    one: IPosedTarget,
    body: number,
    coordinate: number,
  ): boolean =>
    one.laid.some(
      (unknown) => unknown.body === body && unknown.coordinates.includes(coordinate),
    );
  const isKeyedBefore = (body: number, coordinate: number): boolean =>
    posed.some(
      (one) =>
        one.second < second &&
        isLaid(one, body, coordinate) &&
        one.statements.some(
          (st) => staging.statements[st]!.statement.type === "keys",
        ),
    );
  const free: readonly IAutoMovieResolvedPart.IUnknown[] = open.map((unknown) => ({
    ...unknown,
    coordinates: unknown.coordinates.filter(
      (coordinate) =>
        !isKeyedBefore(unknown.body, coordinate) &&
        (!posed.some((one) => one.second < second && isLaid(one, unknown.body, coordinate)) ||
          !posed.some((one) => one.second > second && isLaid(one, unknown.body, coordinate))),
    ),
  }));

  const solve = (
    unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
    missed: ISolvedKnot | null,
  ): IAutoMovieStagingResult<ICounted> => {
    const near: ReturnType<typeof nearTarget> = nearTarget(
      timed,
      pieces,
      { ...target, open: unknowns },
      stated,
      known,
      solved,
    );
    if (!near.success) return near;
    const found: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
      unit,
      second,
      pieces,
      open: unknowns,
      stated: known,
      solved,
      needed: statements,
      near: near.value,
      masses,
      ...(missed === null ? {} : { guess: missed.pose }),
    });
    return found.success
      ? {
          success: true,
          value: { knot: found.value, near: near.value, stated: known },
        }
      : found;
  };
  let answer: IAutoMovieStagingResult<ICounted> = solve(free, null);
  if (!answer.success) return answer;
  const isWhole: boolean = free.every(
    ({ coordinates }, index) => coordinates.length === open[index]!.coordinates.length,
  );
  let asked: readonly IAutoMovieResolvedPart.IUnknown[] = free;
  if (!isWhole && isMissed(answer.value.knot, statements)) {
    asked = open;
    answer = solve(open, answer.value.knot);
    if (!answer.success) return answer;
  }
  let { value: last }: { readonly value: ICounted } = answer;
  const wishes: readonly IAutoMovieResolvedStatement[] = wishesAt(
    staging,
    schedule.seconds,
    second,
  );
  const over: IAutoMovieResolvedPose | null = overTarget({
    added,
    knot: last.knot,
    open: asked,
    carried: (body, freedom) =>
      freedom === "root" ||
      stated(body, freedom) ||
      (known(body, freedom) && wishedValue(wishes, schedule.seconds, second, body, freedom) === null),
  });
  if (over !== null) {
    const summed: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
      unit: `${unit}/over`,
      second,
      pieces,
      open: asked,
      stated: () => true,
      solved,
      needed: statements,
      near: over,
      masses,
    });
    if (!summed.success) return summed;
    last = { knot: summed.value, near: over, stated: () => true };
  }
  const turned: IAutoMovieResolvedPose = turnGoals(
    timed,
    { pieces },
    {
      second,
      statements,
      open: asked.map((one) => ({
        ...one,
        coordinates: one.coordinates.filter(
          (coordinate) => !stated(one.body, coordinate),
        ),
      })),
    },
    solved,
    last.knot.pose,
  );
  if (turned !== last.knot.pose)
    last =
      { ...last, knot: { ...last.knot, pose: turned }, near: turnAlong(last.near, last.knot.pose, turned) };

  const laid: readonly IAutoMovieResolvedPart.IUnknown[] = last.knot.asked
    .filter((part) => part.statements.some((statement) => statements.includes(statement)))
    .flatMap((part) => part.unknowns)
    .map(({ body, root, coordinates }) => ({
      body,
      root: root && target.roots.includes(body),
      coordinates: coordinates.filter((coordinate) => !stated(body, coordinate)),
    }))
    .filter(({ root, coordinates }) => root || coordinates.length > 0);
  return {
    success: true,
    value: laid.length === 0 ? null : { ...target, ...last, laid },
  };
}

/** A solved pose with what its departure was counted from. */
type ICounted = Pick<IPosedTarget, "knot" | "near" | "stated">;

/** Turn a pose by what was added to another one, so that a later solve does not turn it back. */
function turnAlong(
  near: IAutoMovieResolvedPose,
  from: IAutoMovieResolvedPose,
  to: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose {
  return {
    bodies: near.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const [before, after] = [from, to].map(({ bodies }) =>
        bodies.find(({ body }) => body === one.body),
      );
      if (before === undefined || after === undefined || before === after)
        return one;
      return {
        ...one,
        values: one.values.map(
          (value, coordinate) => value + after.values[coordinate]! - before.values[coordinate]!,
        ),
      };
    }),
  };
}

function isMissed(
  { parts }: ISolvedKnot,
  statements: readonly number[],
): boolean {
  return parts.some(({ answers }) =>
    answers.some(
      ({ statement, outcome }) => statements.includes(statement) && outcome.type !== "met",
    ),
  );
}
