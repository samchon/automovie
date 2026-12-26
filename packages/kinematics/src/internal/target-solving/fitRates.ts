import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { lessAdded } from "../frame-adding/lessAdded";
import { sumAdded } from "../frame-adding/sumAdded";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { rateAlong } from "../joint-keeping/rateAlong";
import { statedUntil } from "../joint-keeping/statedUntil";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRateBound } from "../schedule-setting/IRateBound";
import { statementInterval } from "../schedule-setting/statementInterval";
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
 * A frame that moves on does not wait for what meets it. So where a hold or a goal lasts on such a
 * frame the target has the rate of the frame, and an approach that is too short for it tells its miss.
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
  const hasStatedSpeed: boolean = statements.some(
    (statement) => speedAsked(timed, statement, second) !== null,
  );
  if (!hasStatedSpeed) {
    const moving: IAutoMovieStagingResult<boolean> = tracksMoving(
      timed,
      pieces,
      target,
    );
    if (!moving.success) return moving;
    if (!moving.value) return { success: true, value: { target, plans } };
  }

  const found: IAutoMovieStagingResult<readonly IArrival[]> = listArrivals(
    timed,
    movement,
    targets,
    plans,
    index,
  );
  if (!found.success) return found;
  // What a way can end with bounds a speed that is asked, and not that of a frame that moves on.
  const arrivals: readonly IArrival[] = hasStatedSpeed ? found.value : found.value.map((one) => ({ ...one, most: null }));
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
    solveSecond(
      {
        ...at,
        passes: {
          ...at.passes,
          // Without a round the pose that is given stays, and its rates are found all the same.
          solvePose: (name, asked) =>
            at.passes.solvePose(name, { ...asked, rounds: 0 }),
        },
      },
      {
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
      },
    );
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
  const bounded: IAutoMovieStagingResult<ISolvedKnot> = solve(
    timed,
    summed.some(({ most }) => most !== null) ? boundOf(summed) : null,
  );
  if (!bounded.success) return bounded;
  let answer: ISolvedKnot = bounded.value;
  if (summed.some((one) => isOver(answer.pose, one))) {
    const still: IAutoMovieStagingResult<ISolvedKnot> = solve(
      { ...timed, staging: stillStaging(staging, statements) },
      null,
    );
    if (!still.success) return still;
    answer =
      { ...answer, pose: mixRates(still.value.pose, answer.pose, summed) };
  }
  const samePose: boolean = answer.pose.bodies.every((body) => {
    const before: IAutoMovieResolvedPose.IBody | undefined = knot.pose.bodies.find(
      (one) => one.body === body.body,
    );
    if (before === undefined) return false;
    return (
      body.root.position.x === before.root.position.x &&
      body.root.position.y === before.root.position.y &&
      body.root.position.z === before.root.position.z &&
      body.root.rotation.x === before.root.rotation.x &&
      body.root.rotation.y === before.root.rotation.y &&
      body.root.rotation.z === before.root.rotation.z &&
      body.root.rotation.w === before.root.rotation.w &&
      body.values.every((value, coordinate) => value === before.values[coordinate])
    );
  });
  let settledArrivals: readonly IArrival[] = arrivals;
  if (!samePose) {
    const refreshed: IAutoMovieStagingResult<readonly IArrival[]> = listArrivals(
      timed,
      movement,
      targets.map((one, at) => (at === index ? { ...one, knot: answer } : one)),
      plans,
      index,
    );
    if (!refreshed.success) return refreshed;
    settledArrivals = refreshed.value;
  }

  const led: IAutoMovieResolvedPose = lessAdded(added, answer.pose, second);
  const later: IApproachPlan[] = [];
  for (const plan of plans) {
    const one: IArrival | undefined = settledArrivals.find(
      ({ body, freedom }) => body === plan.body && freedom === plan.freedom,
    );
    const meet: IApproachPlan.IMeet | undefined = plan.meets.find(
      (other) => other.target === index,
    );
    if (
      one === undefined ||
      meet === undefined ||
      meet.isBeginStated ||
      plan.stands
    ) {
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

/**
 * Whether any lasting frame goal or relation at `target` holds onto a read-only frame that is
 * moving at `target.second`.
 */
function tracksMoving(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  target: IPosedTarget,
): IAutoMovieStagingResult<boolean> {
  const { staging, schedule } = timed;
  const { second, statements, open } = target;
  const openBodies: ReadonlySet<number> = new Set(open.map(({ body }) => body));
  const side = second === schedule.seconds[0] ? "right" : "left";
  const frames: IAutoMovieResolvedFrame[] = [];
  for (const number of statements) {
    const resolved = staging.statements[number]!;
    const { statement } = resolved;
    const span = statementInterval(staging, schedule.seconds, number);
    if (!(span.start < span.end)) continue;
    const candidates: readonly IAutoMovieResolvedFrame[] =
      statement.type === "goal" && statement.aim.type === "frame"
        ? [resolved.frames[0]!]
        : statement.type === "relation"
          ? resolved.frames.slice(0, 2)
          : [];
    for (const frame of candidates) {
      const bodies: readonly number[] = bodiesOfFrame(frame);
      if (bodies.length === 0 || bodies.some((body) => openBodies.has(body)))
        continue;
      frames.push(frame);
    }
  }
  if (frames.length === 0) return { success: true, value: false };
  const motion: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    frames,
    second,
    side,
  );
  if (!motion.success) return motion;
  // Motion threshold (1e-6 m/s or rad/s) distinguishing an actively moving target frame from numerical rest.
  const moving: boolean = motion.value.some(
    ({ velocity: { linear, angular } }) =>
      AutoMovieGeometryVector3.length(linear) > 1e-6 ||
      AutoMovieGeometryVector3.length(angular) > 1e-6,
  );
  return { success: true, value: moving };
}
