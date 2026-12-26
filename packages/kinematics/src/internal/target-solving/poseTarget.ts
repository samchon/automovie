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
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { nameSecond } from "../staging-opening/nameSecond";
import type { IPosedTarget } from "./IPosedTarget";
import type { ITarget } from "./ITarget";
import { approachOf } from "./approachOf";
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
 * take back what would move a contact or a wish, and the rest of the addition stays.
 *
 * At a held end with no pose of its own, start near the adjoining posture. Otherwise an
 * unconstrained joint can go all the way back to rest while its end is still held, making
 * the mass accelerate just before the movement stops or just after it starts.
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

  const adjacent = adjoiningPosture(timed, target);
  let reference: ISolvedKnot | undefined = adjacent === null
    ? undefined
    : solved.find((one) => one.second === adjacent.second);
  if (adjacent !== null && reference === undefined) {
    const there: ReturnType<typeof nearTarget> = nearTarget(
      timed, pieces, { ...target, second: adjacent.second, open: free }, stated, known, solved,
    );
    if (!there.success) return there;
    const preview: ReturnType<typeof solveSecond> = solveSecond(timed, {
      unit: `${unit}/adjoining`, second: adjacent.second, pieces, open: free, stated: known,
      solved, needed: statements, near: there.value, masses,
    });
    if (!preview.success) return preview;
    reference = preview.value;
  }
  const posture: IAutoMovieResolvedPose | undefined = reference?.pose;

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
    const seed: IAutoMovieResolvedPose = posture === undefined ? near.value : {
      bodies: near.value.bodies.map((one) => {
        if (!adjacent?.bodies.includes(one.body)) return one;
        const other = posture.bodies.find(({ body }) => body === one.body);
        if (other === undefined) return one;
        return {
          ...one,
          values: one.values.map((value, coordinate) =>
            stated(one.body, coordinate) ? value : other.values[coordinate]!,
          ),
        };
      }),
    };
    const found: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
      unit,
      second,
      pieces,
      open: unknowns,
      stated: adjacent === null ? known : (body, freedom) => adjacent.bodies.includes(body) || known(body, freedom),
      solved,
      needed: statements,
      near: seed,
      masses,
      ...(missed === null ? {} : { guess: missed.pose }),
    });
    return found.success
      ? {
          success: true,
          value: { knot: found.value, near: seed, stated: known },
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

  // A base supplies the pose from which the solve departs. A wish that states its own
  // approach also decides how the coordinates it may move reach that pose.
  const approached: readonly IAutoMovieResolvedPart.IUnknown[] = statements.flatMap((number) =>
    approachOf(staging.statements[number]!) !== null &&
      statementInterval(staging, schedule.seconds, number).start === second
      ? timed.reads.statements[number]!.may
      : [],
  );
  const laid: readonly IAutoMovieResolvedPart.IUnknown[] = last.knot.asked
    .filter((part) => part.statements.some((statement) => statements.includes(statement)))
    .flatMap((part) => part.unknowns)
    .map(({ body, root, coordinates }) => ({
      body,
      root: root && target.roots.includes(body),
      coordinates: coordinates.filter((coordinate) => !stated(body, coordinate) ||
        approached.some((one) => one.body === body && one.coordinates.includes(coordinate))),
    }))
    .filter(({ root, coordinates }) => root || coordinates.length > 0);
  return {
    success: true,
    value: laid.length === 0 ? null : { ...target, ...last, laid },
  };
}

/** A solved pose with what its departure was counted from. */
type ICounted = Pick<IPosedTarget, "knot" | "near" | "stated">;

/** The nearest moment in the same hold that asks for a posture of the held chain. */
function adjoiningPosture(
  { staging, reads, schedule: { seconds, phases } }: ITimed,
  { second, statements, open }: ITarget,
): { readonly second: number; readonly bodies: readonly number[] } | null {
  const first: boolean = second === seconds[0];
  if (!first && second !== seconds[1]) return null;
  const holds: readonly number[] = statements.filter((number) => staging.statements[number]!.statement.type === "relation");
  if (holds.length === 0) return null;
  let at: number = first ? Infinity : -Infinity;
  for (const time of seconds)
    if (first ? second < time && time < at : at < time && time < second) at = time;
  if (!phases.some(({ interval }) => interval.start <= Math.min(at, second) && Math.max(at, second) <= interval.end))
    return null;
  for (const number of statements) {
    const { start, end } = statementInterval(staging, seconds, number);
    if (at < start || end < at) return null;
  }
  const wishes: readonly IAutoMovieResolvedStatement[] = wishesAt(staging, seconds, at);
  const bodies: number[] = open.flatMap(({ body, coordinates }) =>
    holds.some((number) => reads.statements[number]!.may.some((one) =>
      one.body === body && one.coordinates.some((coordinate) =>
        coordinates.includes(coordinate) && wishedValue(wishes, seconds, at, body, coordinate) !== null,
      ),
    )) ? [body] : [],
  );
  return bodies.length > 0 ? { second: at, bodies } : null;
}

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
