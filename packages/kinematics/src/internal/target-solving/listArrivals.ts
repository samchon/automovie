import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { lessAdded } from "../frame-adding/lessAdded";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IApproachPlan } from "./IApproachPlan";
import type { IArrival } from "./IArrival";
import type { IPosedTarget } from "./IPosedTarget";
import { earliestShare } from "./earliestShare";

/** Locations stay valid when fitting changes the timing of a meet without reordering it. */
export function indexArrivals(plans: readonly IApproachPlan[]) {
  const byTarget = new Map<number, { plan: number; place: number }[]>();
  for (const [plan, { meets }] of plans.entries())
    for (const [place, { target }] of meets.entries()) {
      let list = byTarget.get(target);
      if (!list) byTarget.set(target, list = []);
      if (list.at(-1)?.plan !== plan) list.push({ plan, place });
    }
  return (target: number) => byTarget.get(target) ?? [];
}

/**
 * Tell how far each freedom has come when a target is met, and in how many seconds.
 *
 * Where the author states when it sets off, its rate at the target has a bound: it can meet
 * the target no earlier in its movement than its range lets it run on behind it. So has a freedom
 * that a pace leads from key to key, because its keys state its begin.
 *
 * A way leads what is stated, and the additions lie on it. So both of its ends are taken without
 * them. Only the range counts for the sum.
 *
 * @param movement The movement in which the ways are laid without the asked speed.
 * @param index Number of the target.
 */
export function listArrivals(
  { passes, staging, schedule }: Pick<ITimed, "passes" | "staging" | "schedule">,
  { pieces, added }: Pick<IMovement, "pieces" | "added">,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
  index: number,
  slots = indexArrivals(plans)(index),
): IAutoMovieStagingResult<readonly IArrival[]> {
  const { second, knot }: IPosedTarget = targets[index]!;
  const led: IAutoMovieResolvedPose = lessAdded(added, knot.pose, second);
  const arrivals: IArrival[] = [];
  const departures = new Map<number, Map<number, IAutoMovieResolvedPose.IBody>>();
  const ends = new Map(led.bodies.map((one) => [one.body, one]));
  const poses = new Map(knot.pose.bodies.map((one) => [one.body, one]));
  for (const { plan, place } of slots) {
    const { body, freedom, start, stands, paced, meets } = plans[plan]!;
    const { time, isBeginStated }: IApproachPlan.IMeet = meets[place]!;
    const before: number = place === 0
      ? start
      : targets[meets[place - 1]!.target]!.second;
    let own = departures.get(body);
    if (!own) departures.set(body, own = new Map());
    let from = own.get(before);
    if (!from) {
      const there = readPose({
        passes, staging, pieces, bodies: [body], second: before,
        side: before === schedule.seconds[staging.bodies[body]!.from] ? "right" : "left",
      });
      if (!there.success) return there;
      from = lessAdded(added, there.value, before).bodies[0]!;
      own.set(before, from);
    }
    const to = ends.get(body)!;
    const seconds: number = second - (paced === null ? time.begin : before);
    if (freedom === "root") {
      const turn: Float64Array = directionsBetween(
        { position: { x: 0, y: 0, z: 0 }, rotation: from.root.rotation },
        { position: { x: 0, y: 0, z: 0 }, rotation: to.root.rotation },
      );
      const { x, y, z } = AutoMovieGeometryVector3.subtract(
        to.root.position,
        from.root.position,
      );
      const about = AutoMovieGeometryQuaternion.rotateVector(
        from.root.rotation,
        { x: turn[3]!, y: turn[4]!, z: turn[5]! },
      );
      // A root has no range, so nothing bounds how far it runs on.
      arrivals.push({
        body,
        freedom,
        way: Float64Array.of(x, y, z, about.x, about.y, about.z),
        seconds,
        most: null,
        paced: null,
        keyed: false,
      });
      continue;
    }
    const whole: number = to.values[freedom]! - from.values[freedom]!;
    let most: number | null = null;
    let least: number | null = null;
    const value = poses.get(body)!.values[freedom]!;
    const leaves: number | null = paced === null
      ? null
      : (from.rates?.[freedom] ?? 0);
    const pace = paced === null
      ? null
      : (staging.statements[paced.statement]!.statement as Extract<IAutoMovieResolvedStatement["statement"], { readonly type: "keys" }>).pace;
    // The rate of an eased pace at the key before runs out evenly beside the way. Any other pace takes the rate of its key as it is.
    const way: number = whole - ((leaves ?? 0) * seconds) / 2;
    if (
      (pace === null ? isBeginStated || stands : pace.type === "eased") &&
      way * whole > 0
    ) {
      const step: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> =
        pace !== null || time.share === null
          ? earliestShare(
              passes,
              pace?.type === "eased" ? (pace.peak ?? 0.5) : time.peak,
              Math.abs(way),
              roomOf(
                staging.bodies[body]!.rig.coordinates[freedom]!,
                value,
                way,
              ),
              AutoMovieKinematicsCoordinateTolerance.allowance({
                rig: staging.bodies[body]!.rig,
                coordinate: freedom,
                tolerance: staging.staging.tolerance,
              }),
              true,
            )
          : passes.shapeStep({
              peak: time.peak,
              meets: { type: "share", share: time.share },
            });
      if (!step.success) return step;
      most = (step.value.product * Math.abs(way)) / seconds;
      if (pace === null && time.share === null) least = step.value.share;
    }
    arrivals.push({
      body,
      freedom,
      way: Float64Array.of(whole),
      seconds,
      most,
      paced: leaves,
      keyed: pace?.type === "keyed",
      ...(least === null ? {} : { least }),
    });
  }
  return { success: true, value: arrivals };
}

/** How far a coordinate may still go in the direction in which it comes. */
function roomOf(
  { least, most }: { readonly least: number; readonly most: number },
  value: number,
  way: number,
): number {
  return Math.max(0, way > 0 ? most - value : value - least);
}
