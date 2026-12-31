import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { lessAdded } from "../frame-adding/lessAdded";
import { sumAdded } from "../frame-adding/sumAdded";
import { readPose } from "../frame-moving/readPose";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { rateAlong } from "../joint-keeping/rateAlong";
import { statedUntil } from "../joint-keeping/statedUntil";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRateBound } from "../schedule-setting/IRateBound";
import { borderSpeed } from "../schedule-setting/borderSpeed";
import { prepareSolvePlan } from "../solve-order/prepareSolvePlan";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { solvedPrefix } from "../span-correcting/solvedPrefix";
import { nameSecond } from "../staging-opening/nameSecond";
import { stillStaging } from "../staging-opening/stillStaging";
import { lengthOfWay } from "../way-playing/lengthOfWay";
import { EASED_PRODUCT } from "./EASED_PRODUCT";
import type { IApproachPlan } from "./IApproachPlan";
import type { IArrival } from "./IArrival";
import type { IPosedTarget } from "./IPosedTarget";
import { arrivalRates } from "./arrivalRates";
import { beforeLaunch } from "./beforeLaunch";
import { earliestShare } from "./earliestShare";
import { fitRelease } from "./fitRelease";
import { indexArrivals } from "./indexArrivals";
import { listArrivals } from "./listArrivals";
import { listSliding } from "./listSliding";
import { mixRates } from "./mixRates";
import { preparePeakShapes } from "./preparePeakShapes";
import { productAtEnd } from "./productAtEnd";
import { rateBackWithin } from "./rateBackWithin";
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
 * whole target by one share, so everything that is held stays held. The keys of a pace state its begin as well, so
 * a freedom that a pace leads takes over its part, and the share at which it passes its key follows from that.
 *
 * Nothing that lasts may slide for a target. So where a hold or a goal goes on and its frames would leave each other
 * while the ways come to rest, the target has the rates that keep it, and an approach that is too short for them
 * tells its miss. Where a base leads a coordinate on behind the target, the coordinate passes it at the rate of
 * that base and makes no stop.
 *
 * A contact that states the speed of its touch has it only until then. Its rates stand in `before`, and those of
 * the pose are what the contact holds from then on.
 *
 * The speed is asked of the sum of the ways and the additions. The bound of a way so moves by the
 * rate of what is added to it.
 *
 * @param movement The movement in which the ways are laid without the asked speed.
 * @param index Number of the target.
 * @param based The movement without any way, which tells how the bases lead on. Absent, none does.
 */
export function fitRates(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "added">,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
  index: number,
  based: readonly IAutoMovieResolvedPieces[] = [],
  slots = indexArrivals(plans)(index),
  shapeOf: ReturnType<typeof preparePeakShapes> = preparePeakShapes(timed.passes),
  positionsOf: () => ReturnType<typeof solvedPrefix> = () => solvedPrefix(targets.map(({ knot }) => knot)),
  participants?: Int32Array,
): IAutoMovieStagingResult<IFitted> {
  const { pieces, added } = movement;
  const target: IPosedTarget = targets[index]!;
  const { second, statements, knot } = target;
  timed = beforeLaunch(timed, pieces, statements, second, knot.pose);
  const release = fitRelease(timed, pieces, target);
  timed = release.timed;
  const { passes, staging } = timed;
  const hasStatedSpeed: boolean = release.held.length > 0 || statements.some(
    (statement) => speedAsked(timed, statement, second) !== null,
  );
  const sliding: IAutoMovieStagingResult<readonly number[]> = hasStatedSpeed
    ? { success: true, value: [] }
    : listSliding(timed, pieces, target);
  if (!sliding.success) return sliding;
  const onward: IAutoMovieStagingResult<readonly IOnward[]> = hasStatedSpeed
    ? { success: true, value: [] }
    : listOnward(timed, slots.map(({ plan }) => plans[plan]!), index, second, based);
  if (!onward.success) return onward;
  if (
    !hasStatedSpeed &&
    sliding.value.length === 0 &&
    onward.value.length === 0
  )
    return { success: true, value: { target, plans } };
  const needed: readonly number[] = [
    ...new Set([...statements, ...sliding.value]),
  ];

  const found: IAutoMovieStagingResult<readonly IArrival[]> = listArrivals(
    timed,
    movement,
    targets,
    plans,
    index,
    slots,
    shapeOf,
  );
  if (!found.success) return found;
  // What a way can end with bounds a speed that is asked, and not that of a frame that moves on.
  const arrivals: readonly IArrival[] = hasStatedSpeed
    ? found.value
    : found.value.map((one) => ({ ...one, most: null }));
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
  const goesOn: IAutoMovieResolvedPose = {
    bodies: near.value.bodies.map((one) => {
      const held = release.held.find(({ body }) => body === one.body);
      if (held) return { ...one, velocity: held.velocity };
      const own: readonly IOnward[] = onward.value.filter(
        ({ body }) => body === one.body,
      );
      if (own.length === 0 || one.rates === null) return one;
      const rates: Float64Array = one.rates.slice();
      for (const { coordinate, rate } of own) rates[coordinate] = rate;
      return { ...one, rates };
    }),
  };

  // The flight supplies the held root's incoming rate. Leaving that
  // root free would split the rate error between load and carrier.
  const open = release.held.length === 0 ? target.open : target.open.map((one) =>
    one.root && release.held.some(({ body }) => body === one.body)
      ? { ...one, root: false }
      : one);
  // The way ends with the speed of the touch. What holds from then on asks its own rate behind the second.
  const isTouched: boolean = statements.some((statement) =>
    (borderSpeed(staging.statements[statement]!, timed.schedule.seconds, second, "left") ?? 0) !== 0);
  const unit: string = `${staging.staging.id}/${nameSecond(timed, second)}/rates`;
  const positions = positionsOf();
  const plan = prepareSolvePlan((asked) => passes.orderSolve(asked), passes.weighRig);
  const written = statedUntil(timed, second);
  let reported = target.reported;
  const tell: ITimed["passes"]["tell"] = (...args) => {
    reported = true;
    passes.tell(...args);
  };
  const fitted = (knot: ISolvedKnot): IPosedTarget => ({
    ...target,
    knot,
    ...(reported && { reported: true as const }),
  });
  const solve = (
    at: ITimed,
    bound: IRateBound | null,
    side: AutoMovieCompilerSide | null = isTouched ? "left" : null,
    rated: IAutoMovieResolvedPose = goesOn,
  ): IAutoMovieStagingResult<ISolvedKnot> =>
    solveSecond(
      { ...at, passes: { ...at.passes, tell } },
      {
        unit,
        second,
        pieces,
        open: side === "right" ? target.open : open,
        stated: written,
        ...positions,
        participants,
        plan,
        needed,
        near: rated,
        guess: knot.pose,
        // The common tangent also uses the solved contact as its anchor.
        // A zero-round position request would still reopen the incoming hold.
        rated: side ?? "both",
        ...(bound === null ? {} : { rates: bound }),
      },
    );
  const addedAt = (body: number, freedom: number): number => sumAdded(added, body, second, "left")?.rates[freedom] ??
    0;
  const summed: readonly IArrival[] = arrivals.map((one, index): IArrival => {
    const { body, freedom, way, most } = one;
    if (freedom === "root") return one;
    const { id, rig } = staging.bodies[body]!;
    const speed: number | undefined = hasStatedSpeed
      ? coordinateLimits(id, rig, freedom).speed?.limit.value
      : undefined;
    // A carrier can deliver the departure rate with the extra rate term
    // even when its approach starts at a stated instant. Only a prescribed
    // pace or share requires the rate of the single step.
    const slot = slots[index]!;
    const plan = plans[slot.plan]!;
    const carries = release.carriers?.has(body) && plan.paced === null &&
      plan.meets[slot.place]!.time.share === null;
    const withAdded: number | null = most === null || carries
      ? null
      : most + Math.sign(way[0]!) * addedAt(body, freedom);
    const capped: number | null =
      speed === undefined
        ? withAdded
        : withAdded === null
          ? speed
          : Math.min(withAdded, speed);
    return capped === most ? one : { ...one, most: capped };
  });
  const isOver = (pose: IAutoMovieResolvedPose, one: IArrival): boolean => one.most !== null &&
    rateAlong(pose, one) > one.most;
  const bounded: IAutoMovieStagingResult<ISolvedKnot> = solve(
    timed,
    boundOf(timed, summed, addedAt, knot.pose, hasStatedSpeed),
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
      slots,
      shapeOf,
    );
    if (!refreshed.success) return refreshed;
    settledArrivals = refreshed.value;
  }

  const led: IAutoMovieResolvedPose = lessAdded(added, answer.pose, second);
  let later: IApproachPlan[] | undefined;
  for (const [position, { plan: number, place }] of slots.entries()) {
    const plan = plans[number]!;
    const one = settledArrivals[position]!;
    const meet = plan.meets[place]!;
    if (
      meet.isBeginStated ||
      // The grip fixes the carrier's opening pose, but its departure can
      // still be delayed to deliver the release speed.
      (plan.stands && !release.carriers?.has(plan.body)) ||
      plan.paced !== null
    ) {
      // The way takes the step that has given the bound of its speed.
      if (hasStatedSpeed && one.least !== undefined) {
        const meets = plan.meets.slice();
        meets[place] = { ...meet, time: { ...meet.time, least: one.least } };
        (later ??= plans.slice())[number] = { ...plan, meets };
      }
      continue;
    }
    const way: number = lengthOfWay(one);
    const rate: number = rateAlong(led, one);
    if (way === 0 || rate * one.seconds < EASED_PRODUCT * way) continue;
    const room = roomBehind(timed, answer.pose, one);
    const near = one.freedom === "root"
      ? 0
      : AutoMovieKinematicsCoordinateTolerance.allowance({
          rig: staging.bodies[one.body]!.rig,
          coordinate: one.freedom,
          tolerance: staging.staging.tolerance,
        });
    const step: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = earliestShare(
      passes, meet.time.peak, way, room, near, false, shapeOf(meet.time.peak),
    );
    if (!step.success) return step;
    const seconds: number = (step.value.product * way) / rate;
    // Without any room there is no begin that is late enough, and the way back shows it.
    const time: IApproachPlan.IMeet["time"] = seconds > 0
      ? { ...meet.time, begin: second - seconds }
      : meet.time;
    // The first step and the incoming rate both contribute to arrival.
    // The latter is available only after the preceding plan has been laid.
    const delay = one.freedom !== "root" && plan.meets[0] === meet &&
      time.begin > meet.time.begin && meet.time.share === null &&
      plan.meets.every((item) => item.beside.length === 0)
      ? { begin: meet.time.begin, delayed: time.begin, room, near }
      : undefined;
    const meets = plan.meets.slice();
    meets[place] = { ...meet, time, ...(delay && { delay }) };
    (later ??= plans.slice())[number] = { ...plan, meets };
  }
  if (!isTouched)
    return { success: true, value: { target: fitted(answer), plans: later ?? plans } };
  const behind: IAutoMovieStagingResult<ISolvedKnot> = solve(
    timed,
    null,
    "right",
    {
      bodies: answer.pose.bodies.map((one) => ({
        ...one,
        ...(target.open.some(({ body }) => body === one.body) && { velocity: STILL, rates: new Float64Array(one.values.length) }),
      })),
    },
  );
  if (!behind.success) return behind;
  return {
    success: true,
    value: {
      target: fitted({ ...behind.value, before: answer.pose }),
      plans: later ?? plans,
    },
  };
}

/** The speed of a body that stands. */
const STILL: NonNullable<IAutoMovieResolvedPose.IBody["velocity"]> = {
  linear: { x: 0, y: 0, z: 0 },
  angular: { x: 0, y: 0, z: 0 },
};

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

/**
 * Bound the rates with which the ways end.
 *
 * Along its way a freedom may have the most that its range allows. On either side it may have what its
 * greatest acceleration allows at both ends of the cubic, including the rate at the previous key.
 *
 * One that turns back at the target has gone further before. So a rate back has the room that its range leaves
 * behind the target, and none at the end of the range, whatever else the freedom may do.
 *
 * @param addedAt The rate of what is added to a freedom there.
 * @param pose The pose of the target.
 */
function boundOf(
  { staging }: Pick<ITimed, "staging">,
  arrivals: readonly IArrival[],
  addedAt: (body: number, freedom: number) => number,
  pose: IAutoMovieResolvedPose,
  hasStatedSpeed: boolean,
): IRateBound | null {
  const bounds = arrivals.flatMap((
    { body, freedom, way: [whole], seconds, most, paced, keyed },
  ) => {
    if (freedom === "root") return [];
    const ends: [least: number, most: number] = [-Infinity, Infinity];
    if (most !== null) ends[whole! > 0 ? 1 : 0] = whole! > 0 ? most : -most;
    const { id, rig } = staging.bodies[body]!;
    const limits = coordinateLimits(id, rig, freedom);
    if (hasStatedSpeed && limits.speed !== null) {
      const speed: number = limits.speed.limit.value;
      const lower: number = Math.max(ends[0], -speed);
      const upper: number = Math.min(ends[1], speed);
      if (lower <= upper) {
        ends[0] = lower;
        ends[1] = upper;
      }
    }
    if (paced === null) {
      const { values } = pose.bodies.find((one) => one.body === body)!;
      // Only the outer range bounds the whole way. A dependent border may itself be moving.
      const range = rig.coordinates[freedom]!;
      const value: number = values[freedom]!;
      const added: number = addedAt(body, freedom);
      if (whole! >= 0)
        ends[0] = Math.max(ends[0], added - rateBackWithin(whole!, range.most - value, seconds));
      if (whole! <= 0)
        ends[1] = Math.min(ends[1], added + rateBackWithin(-whole!, value - range.least, seconds));
    }
    // A ramp or a damped pace need not follow the cubic through its ends.
    const rates = paced !== null && !keyed ? null : arrivalRates(whole!, seconds, paced,
      limits.acceleration?.limit.value ?? Infinity);
    if (rates !== null) {
      const added: number = addedAt(body, freedom);
      const lower = Math.max(ends[0], added + rates[0]);
      const upper = Math.min(ends[1], added + rates[1]);
      if (lower <= upper) {
        ends[0] = lower;
        ends[1] = upper;
      }
    }
    return ends[0] === -Infinity && ends[1] === Infinity ? [] : [{ body, freedom, ends }];
  });
  if (bounds.length === 0) return null;
  return (body, freedom) => bounds.find((one) => one.body === body && one.freedom === freedom)?.ends ??
    null;
}

/** A coordinate whose approach hands it back to a moving base at the target. */
interface IOnward {
  readonly body: number;
  readonly coordinate: number;
  readonly rate: number;
}

/** Read the outgoing rates only where a stated curve takes over at the last target of a plan. */
function listOnward(
  { staging, schedule, passes }: ITimed,
  plans: readonly IApproachPlan[],
  index: number,
  second: number,
  based: readonly IAutoMovieResolvedPieces[],
): IAutoMovieStagingResult<readonly IOnward[]> {
  const ending = plans.filter(({ body, freedom, until, meets }) =>
    freedom !== "root" && until === second && meets.at(-1)?.target === index &&
    second < schedule.seconds[staging.bodies[body]!.to]!);
  if (ending.length === 0 || based.length === 0)
    return { success: true, value: [] };
  const outgoing = readPose({
    staging,
    passes,
    pieces: based,
    bodies: new Set(ending.map(({ body }) => body)),
    second,
    side: "right",
  });
  if (!outgoing.success) return outgoing;
  return {
    success: true,
    value: ending.flatMap(({ body, freedom }): readonly IOnward[] => {
      if (freedom === "root") return [];
      const rate: number = outgoing.value.bodies.find((one) => one.body === body)?.rates?.[freedom] ?? 0;
      return rate === 0 ? [] : [{ body, coordinate: freedom, rate }];
    }),
  };
}
