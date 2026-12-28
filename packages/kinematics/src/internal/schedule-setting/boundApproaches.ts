import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { flightsOf } from "../flight-timing/flightsOf";
import { lessAdded } from "../frame-adding/lessAdded";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { rateAlong } from "../joint-keeping/rateAlong";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";
import type { IApproach } from "../target-solving/IApproach";
import type { IApproachPlan } from "../target-solving/IApproachPlan";
import type { IArrival } from "../target-solving/IArrival";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { approachOf } from "../target-solving/approachOf";
import { listArrivals } from "../target-solving/listArrivals";
import { lengthOfWay } from "../way-playing/lengthOfWay";
import type { IAskedDuration } from "./IAskedDuration";
import { fastestNeed } from "./fastestNeed";

/**
 * Bound the time to each target by what the joints on the way to it can do.
 *
 * The way of a joint to its target is one step of a known shape, so its greatest speed and its
 * greatest acceleration follow from its length and its time. The least time is then a formula,
 * and no movement has to be laid first to be found too fast. Of all joints that go from one
 * moment to another the slowest one counts.
 *
 * A joint that arrives with a stated speed has no fixed shape before its time is known. It is
 * bounded by its way at its greatest speed alone. One with movements beside the main one goes
 * more than its way, and the check of the finished curves bounds it. More time slows no addition,
 * so none counts here. Under nonzero gravity, lengthening a ballistic flight raises takeoff and
 * landing velocities, so airborne joint approaches do not stretch the flight clock.
 *
 * @param movement The movement through the targets.
 */
export function boundApproaches(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "added">,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
): IAutoMovieStagingResult<readonly IAskedDuration[]> {
  const { passes, staging, reads, schedule } = timed;
  const { seconds } = schedule;
  const hasGravity: boolean =
    AutoMovieGeometryVector3.length(staging.staging.gravity) > 0;
  let flightsByBody: Map<number, IAutoMovieMotionInterval[]> | null | undefined;
  const planBodies: Set<number> = new Set();
  const planIndex: Map<
    number,
    Map<number | "root", Map<number, { readonly plan: IApproachPlan; readonly place: number }>>
  > = new Map();
  for (const plan of plans) {
    if (!staging.bodies[plan.body]!.fixed) planBodies.add(plan.body);
    let byFreedom = planIndex.get(plan.body);
    if (byFreedom === undefined) {
      byFreedom = new Map();
      planIndex.set(plan.body, byFreedom);
    }
    let byTarget = byFreedom.get(plan.freedom);
    if (byTarget === undefined) {
      byTarget = new Map();
      byFreedom.set(plan.freedom, byTarget);
    }
    for (let place: number = 0; place < plan.meets.length; ++place) {
      const targetIndex: number = plan.meets[place]!.target;
      if (!byTarget.has(targetIndex))
        byTarget.set(targetIndex, { plan, place });
    }
  }
  const fastestWays: Set<number> = new Set();
  for (const { way: { statement, path, shortest } } of timed.ways)
    if (path.pace.type === "fastest" && shortest !== null)
      fastestWays.add(statement);
  let bodyMomentsBySecond: Map<number, Map<number, number>> | undefined;
  let anyMomentBySecond: Map<number, number> | undefined;
  const overlapsGravityFlight = (
    body: number,
    start: number,
    end: number,
  ): boolean => {
    if (!hasGravity || staging.bodies[body]!.fixed) return false;
    if (flightsByBody === undefined) {
      const hasFreeUnfixed: boolean = timed.holders.some(
        (one) =>
          one.holder === -1 &&
          one.relations.length === 0 &&
          planBodies.has(one.body),
      );
      if (!hasFreeUnfixed) {
        flightsByBody = null;
      } else {
        const grouped: Map<number, IAutoMovieMotionInterval[]> = new Map();
        for (const flight of flightsOf(timed, rootSections(timed, true), planBodies)) {
          const list: IAutoMovieMotionInterval[] | undefined = grouped.get(
            flight.body,
          );
          if (list === undefined) grouped.set(flight.body, [flight.interval]);
          else list.push(flight.interval);
        }
        flightsByBody = grouped;
      }
    }
    const own: readonly IAutoMovieMotionInterval[] | undefined =
      flightsByBody?.get(body);
    return (
      own !== undefined &&
      own.some((flight) => flight.start < end && start < flight.end)
    );
  };
  const slowest: Map<string, IAskedDuration> = new Map(timed.approaches);
  for (const [index, target] of targets.entries()) {
    const arrivals: IAutoMovieStagingResult<readonly IArrival[]> = listArrivals(
      timed,
      movement,
      targets,
      plans,
      index,
    );
    if (!arrivals.success) return arrivals;
    const led: IAutoMovieResolvedPose = lessAdded(
      movement.added,
      target.knot.pose,
      target.second,
    );
    for (const one of arrivals.value) {
      const { body, freedom } = one;
      const way: number = lengthOfWay(one);
      // The pace of its keys leads one that is paced, and has no step of its own here.
      if (freedom === "root" || way === 0 || one.paced !== null) continue;
      const entry = planIndex.get(body)!.get(freedom)!.get(index)!;
      const { plan, place } = entry;
      const meet: IApproachPlan.IMeet = plan.meets[place]!;
      if (meet.beside.length > 0) continue;
      const rawRate: number = rateAlong(led, one);
      const rate: number = Math.abs(rawRate) <= 1e-9 ? 0 : rawRate;
      // A way whose limits give no fastest course is played as one eased step.
      const fastest: boolean = fastestWays.has(meet.statement);
      const need: IAutoMovieStagingResult<INeed | null> = needOf(
        one,
        way,
        rate,
        meet.time,
        fastest,
      );
      if (!need.success) return need;
      if (need.value === null) continue;

      const from: number = originOf(plan, place);
      const to: number = momentAt(target.second, [meet.statement], body);
      const startSecond: number = seconds[from]!;
      const endSecond: number = seconds[to]!;
      const length: number = endSecond - startSecond;
      if (
        from === to ||
        length <= 0 ||
        overlapsGravityFlight(body, startSecond, endSecond)
      )
        continue;
      // A begin before the target before it takes its share of the time between both.
      const isShared: boolean = rate === 0 && !meet.isBeginStated;
      const least: number = isShared
        ? (need.value.seconds * length) / one.seconds
        : need.value.seconds + (meet.isBeginStated ? meet.time.begin - seconds[from]! : 0);
      const name: string = `${from}/${to}`;
      if (least <= (slowest.get(name)?.bound.least ?? 0)) continue;
      slowest.set(name, {
        statement: meet.statement,
        bound: {
          from,
          to,
          least,
          most: Infinity,
          prefers: null,
          statement: null,
          limit: need.value.limit,
        },
      });
    }
  }
  return { success: true, value: [...slowest.values()] };

  /** The least seconds up to the target, or `null` where no limit is stated. */
  function needOf(
    { body, freedom }: IArrival,
    way: number,
    rate: number,
    { peak, share }: IApproachPlan.IMeet["time"],
    fastest: boolean,
  ): IAutoMovieStagingResult<INeed | null> {
    const { id, rig } = staging.bodies[body]!;
    const { speed, acceleration } = coordinateLimits(
      id,
      rig,
      freedom as number,
    );
    if (rate !== 0)
      return { success: true, value: speed === null ? null : { seconds: way / speed.limit.value, limit: speed } };
    if (fastest)
      return { success: true, value: fastestNeed(way, speed, acceleration) };
    const step: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = passes.shapeStep(
      {
        peak,
        meets: share === null
          ? { type: "product", product: 0 }
          : { type: "share", share },
      },
    );
    if (!step.success) return step;
    const { bends, thirds, greatest, share: met, done } = step.value;
    const whole: number = way / done;
    // The acceleration is straight between the bends, so it is greatest at one of them.
    const rising: number = thirds[0] * bends[0];
    const steepest: number = Math.max(
      Math.abs(rising),
      Math.abs(rising + thirds[1] * (bends[1] - bends[0])),
    );
    const needs: readonly INeed[] = [
      ...(speed === null ? [] : [{ seconds: (met * greatest * whole) / speed.limit.value, limit: speed }]),
      ...(acceleration === null
        ? []
        : [{ seconds: met * Math.sqrt((steepest * whole) / acceleration.limit.value), limit: acceleration }]),
    ];
    return {
      success: true,
      value: needs.length === 0
        ? null
        : needs.reduce((most, other) => (other.seconds > most.seconds
            ? other
            : most)),
    };
  }

  /** The moment from which the time of a movement counts. */
  function originOf(
    { body, freedom, start, meets }: IApproachPlan,
    place: number,
  ): number {
    const { statement, isBeginStated }: IApproachPlan.IMeet = meets[place]!;
    if (isBeginStated) {
      const approach: IApproach | null = approachOf(
        staging.statements[statement]!,
      );
      const own: IApproach.IOwn | undefined = approach?.own.find(
        (one) => one.body === body && one.coordinates.includes(freedom as number),
      );
      const stated: number | null = own?.from ?? approach?.from ?? null;
      if (stated !== null) return stated;
    }
    const before: IApproachPlan.IMeet | undefined = meets[place - 1];
    return before === undefined
      ? momentAt(start, [], body)
      : momentAt(targets[before.target]!.second, [before.statement], body);
  }

  /**
   * The moment that lies at a second. Several may lie there by chance and part when the times
   * change, so the one that belongs to the movement comes first. An addition leads nobody.
   */
  function momentAt(
    second: number,
    statements: readonly number[],
    body: number,
  ): number {
    for (const number of statements) {
      const { from, to, moments } = staging.statements[number]!;
      if (seconds[from] === second) return from;
      if (seconds[to] === second) return to;
      for (const moment of moments)
        if (seconds[moment] === second) return moment;
    }
    const birth: number = staging.bodies[body]!.from;
    if (seconds[birth] === second) return birth;
    bodyMomentsBySecond ??= new Map();
    let bySecond: Map<number, number> | undefined = bodyMomentsBySecond.get(body);
    if (bySecond === undefined) {
      bySecond = new Map();
      const record = (moment: number): void => {
        const at: number = seconds[moment]!;
        if (!bySecond!.has(at)) bySecond!.set(at, moment);
      };
      for (let number: number = 0; number < staging.statements.length; ++number) {
        const resolved = staging.statements[number]!;
        if (resolved.statement.type === "addition") continue;
        if (!reads.statements[number]!.may.some((one) => one.body === body))
          continue;
        record(resolved.from);
        record(resolved.to);
        for (const moment of resolved.moments) record(moment);
      }
      bodyMomentsBySecond.set(body, bySecond);
    }
    const bodyMatch: number | undefined = bySecond.get(second);
    if (bodyMatch !== undefined) return bodyMatch;
    if (anyMomentBySecond === undefined) {
      anyMomentBySecond = new Map();
      for (let moment: number = 0; moment < staging.moments.length; ++moment) {
        const at: number = seconds[moment]!;
        if (!anyMomentBySecond.has(at)) anyMomentBySecond.set(at, moment);
      }
    }
    return anyMomentBySecond.get(second)!;
  }
}

type INeed = NonNullable<ReturnType<typeof fastestNeed>>;
