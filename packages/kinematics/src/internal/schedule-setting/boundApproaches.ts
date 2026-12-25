import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { lessAdded } from "../frame-adding/lessAdded";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { rateAlong } from "../joint-keeping/rateAlong";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IApproach } from "../target-solving/IApproach";
import type { IApproachPlan } from "../target-solving/IApproachPlan";
import type { IArrival } from "../target-solving/IArrival";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { approachOf } from "../target-solving/approachOf";
import { listArrivals } from "../target-solving/listArrivals";
import { lengthOfWay } from "../way-playing/lengthOfWay";
import type { IAskedDuration } from "./IAskedDuration";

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
 * so none counts here.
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
  const slowest: Map<string, IAskedDuration> = new Map();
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
      if (freedom === "root" || way === 0) continue;
      const plan: IApproachPlan = plans.find(
        (other) => other.body === body && other.freedom === freedom && other.meets.some((
          meet,
        ) => meet.target === index),
      )!;
      const place: number = plan.meets.findIndex(
        (meet) => meet.target === index,
      );
      const meet: IApproachPlan.IMeet = plan.meets[place]!;
      if (meet.beside.length > 0) continue;
      const rawRate: number = rateAlong(led, one);
      const rate: number = Math.abs(rawRate) <= 1e-9 ? 0 : rawRate;
      const statement = staging.statements[meet.statement]!.statement;
      const fastest: boolean =
        statement.type === "path" && statement.pace.type === "fastest";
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
      const length: number = seconds[to]! - seconds[from]!;
      if (from === to || !(length > 0)) continue;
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
    if (fastest) {
      if (speed === null && acceleration === null)
        return { success: true, value: null };
      if (acceleration === null)
        return { success: true, value: { seconds: way / speed!.limit.value, limit: speed! } };
      const a: number = acceleration.limit.value;
      if (speed === null)
        return { success: true, value: { seconds: 2 * Math.sqrt(way / a), limit: acceleration } };
      const v: number = speed.limit.value;
      // Rest-to-rest triangular or trapezoidal minimum time under constant speed and acceleration limits.
      return {
        success: true,
        value:
          way <= (v * v) / a
            ? { seconds: 2 * Math.sqrt(way / a), limit: acceleration }
            : { seconds: way / v + v / a, limit: speed },
      };
    }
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
    const momentsOf = (number: number): readonly number[] => {
      const { from, to, moments } = staging.statements[number]!;
      return [from, to, ...moments];
    };
    const near: readonly number[] = [
      ...statements.flatMap(momentsOf),
      staging.bodies[body]!.from,
      ...[...staging.statements.keys()]
        .filter((number) => staging.statements[number]!.statement.type !== "addition" && reads.statements[number]!.may.some((
          one,
        ) => one.body === body))
        .flatMap(momentsOf),
      ...staging.moments.keys(),
    ];
    return near.find((moment) => seconds[moment] === second)!;
  }
}

/** The least seconds of one movement, with the limit that asks for them. */
interface INeed {
  readonly seconds: number;
  readonly limit: IAutoMovieStagingOpponentLimit;
}
