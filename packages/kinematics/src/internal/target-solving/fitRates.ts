import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { lessAdded } from "../frame-adding/lessAdded";
import { sumAdded } from "../frame-adding/sumAdded";
import { rateAlong } from "../joint-keeping/rateAlong";
import { statedUntil } from "../joint-keeping/statedUntil";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRateBound } from "../schedule-setting/IRateBound";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { nameSecond } from "../staging-opening/nameSecond";
import { stillStaging } from "../staging-opening/stillStaging";
import { lengthOfWay } from "../way-playing/lengthOfWay";
import { EASED_PRODUCT } from "./EASED_PRODUCT";
import type { IApproachPlan } from "./IApproachPlan";
import type { IArrival } from "./IArrival";
import type { IPosedTarget } from "./IPosedTarget";
import { earliestShare } from "./earliestShare";
import { listArrivals } from "./listArrivals";
import { mixRates } from "./mixRates";
import { productAtEnd } from "./productAtEnd";
import { ratedPose } from "./ratedPose";
import { solveSecond } from "./solveSecond";
import { speedAsked } from "./speedAsked";

/**
 * Turn the speed that is asked at a target into rates of the joints, at the pose that is
 * there.
 *
 * The pose is never bent for a speed. A freedom that arrives faster than its movement allows
 * sets off later when nobody states its begin. Where the begin is stated it keeps it: the
 * others take over what they can, and what is then still too fast lowers the speed of the
 * whole target by one share, so everything that is held stays held.
 *
 * The speed is asked of the sum of the ways and the additions. The bound of a way so moves by the
 * rate of what is added to it.
 *
 * @param movement The movement in which the ways are laid without the asked speed.
 * @param index Number of the target.
 */
export function fitRates(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "added">,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
  index: number,
): IAutoMovieStagingResult<IFitted> {
  const { passes, staging } = timed;
  const { pieces, added } = movement;
  const target: IPosedTarget = targets[index]!;
  const { second, statements, knot } = target;
  if (
    statements.every((statement) => speedAsked(timed, statement, second) === null)
  )
    return { success: true, value: { target, plans } };

  const found: IAutoMovieStagingResult<readonly IArrival[]> = listArrivals(
    timed,
    movement,
    targets,
    plans,
    index,
  );
  if (!found.success) return found;
  const arrivals: readonly IArrival[] = found.value;
  if (arrivals.length === 0) return { success: true, value: { target, plans } };
  const begin: number = second -
    Math.max(...arrivals.map(({ seconds }) => seconds));
  const product: IAutoMovieStagingResult<number> = productAtEnd(
    timed,
    pieces,
    target,
    begin,
  );
  if (!product.success) return product;
  const near: IAutoMovieStagingResult<IAutoMovieResolvedPose> = ratedPose(
    timed,
    movement,
    target,
    arrivals,
    product.value,
  );
  if (!near.success) return near;

  const unit: string = `${staging.staging.id}/${nameSecond(timed, second)}/rates`;
  const solve = (
    at: ITimed,
    bound: IRateBound | null,
  ): IAutoMovieStagingResult<ISolvedKnot> =>
    solveSecond(at, {
      unit,
      second,
      pieces,
      open: target.open,
      stated: statedUntil(timed, second),
      solved: targets.map((one) => one.knot),
      needed: statements,
      near: near.value,
      guess: knot.pose,
      ...(bound === null ? {} : { rates: bound }),
    });
  const free: IAutoMovieStagingResult<ISolvedKnot> = solve(timed, null);
  if (!free.success) return free;
  let answer: ISolvedKnot = free.value;
  const summed: readonly IArrival[] = arrivals.map((one): IArrival => {
    const { body, freedom, way, most } = one;
    if (most === null || freedom === "root") return one;
    return {
      ...one,
      most: most + Math.sign(way[0]!) * (sumAdded(added, body, second, "left")?.rates[freedom] ?? 0),
    };
  });
  const isOver = (pose: IAutoMovieResolvedPose, one: IArrival): boolean => one.most !== null &&
    rateAlong(pose, one) > one.most;
  if (summed.some((one) => isOver(answer.pose, one))) {
    const bounded: IAutoMovieStagingResult<ISolvedKnot> = solve(
      timed,
      boundOf(summed),
    );
    if (!bounded.success) return bounded;
    answer = bounded.value;
    if (summed.some((one) => isOver(answer.pose, one))) {
      const still: IAutoMovieStagingResult<ISolvedKnot> = solve(
        { ...timed, staging: stillStaging(staging, statements) },
        null,
      );
      if (!still.success) return still;
      answer =
        { ...answer, pose: mixRates(still.value.pose, answer.pose, summed) };
    }
  }

  const led: IAutoMovieResolvedPose = lessAdded(added, answer.pose, second);
  const later: IApproachPlan[] = [];
  for (const plan of plans) {
    const one: IArrival | undefined = arrivals.find(
      ({ body, freedom }) => body === plan.body && freedom === plan.freedom,
    );
    const meet: IApproachPlan.IMeet | undefined = plan.meets.find(
      (other) => other.target === index,
    );
    if (one === undefined || meet === undefined || meet.isBeginStated) {
      later.push(plan);
      continue;
    }
    const way: number = lengthOfWay(one);
    const rate: number = rateAlong(led, one);
    if (way === 0 || rate * one.seconds < EASED_PRODUCT * way) {
      later.push(plan);
      continue;
    }
    const step: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = earliestShare(
      passes,
      meet.time.peak,
      way,
      roomBehind(timed, answer.pose, one),
      one.freedom === "root"
        ? 0
        : AutoMovieKinematicsCoordinateTolerance.allowance({
            rig: staging.bodies[one.body]!.rig,
            coordinate: one.freedom,
            tolerance: staging.staging.tolerance,
          }),
    );
    if (!step.success) return step;
    const seconds: number = (step.value.product * way) / rate;
    // Without any room there is no begin that is late enough, and the way back shows it.
    const time: IApproachPlan.IMeet["time"] = seconds > 0
      ? { ...meet.time, begin: second - seconds }
      : meet.time;
    later.push({
      ...plan,
      meets: plan.meets.map((other) => (other === meet
        ? { ...meet, time }
        : other)),
    });
  }
  return {
    success: true,
    value: { target: { ...target, knot: answer }, plans: later },
  };
}

/** One target with its rates, and the plans with the begins that these need. */
interface IFitted {
  readonly target: IPosedTarget;
  readonly plans: readonly IApproachPlan[];
}

/** How far a freedom may go on behind the target. A root may go anywhere. */
function roomBehind(
  { staging }: ITimed,
  pose: IAutoMovieResolvedPose,
  { body, freedom, way }: IArrival,
): number {
  if (freedom === "root") return Infinity;
  const { least, most } = staging.bodies[body]!.rig.coordinates[freedom]!;
  const value: number = pose.bodies.find(
    (one) => one.body === body,
  )!.values[freedom]!;
  return Math.max(0, way[0]! > 0 ? most - value : value - least);
}

/** Bound the rates along the ways alone. Against its way a freedom may arrive with any. */
function boundOf(arrivals: readonly IArrival[]): IRateBound {
  return (body, freedom) => {
    const one: IArrival | undefined = arrivals.find(
      (other) => other.body === body && other.freedom === freedom,
    );
    if (one === undefined || one.most === null) return null;
    return one.way[0]! > 0 ? [-Infinity, one.most] : [-one.most, Infinity];
  };
}
