import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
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

/**
 * Tell how far each freedom has come when a target is met, and in how many seconds.
 *
 * Where the author states when it sets off, its rate at the target has a bound: it can meet
 * the target no earlier in its movement than its range lets it run on behind it. A freedom
 * that a pace leads from key to key arrives as that pace says and is not listed.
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
): IAutoMovieStagingResult<readonly IArrival[]> {
  const { second, knot }: IPosedTarget = targets[index]!;
  const led: IAutoMovieResolvedPose = lessAdded(added, knot.pose, second);
  const arrivals: IArrival[] = [];
  for (const { body, freedom, start, stands, paced, meets } of plans) {
    if (paced !== null) continue;
    const place: number = meets.findIndex(({ target }) => target === index);
    if (place === -1) continue;
    const { time, isBeginStated }: IApproachPlan.IMeet = meets[place]!;
    const before: number = place === 0
      ? start
      : targets[meets[place - 1]!.target]!.second;
    const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: [body],
      second: before,
      side: before === schedule.seconds[staging.bodies[body]!.from]
        ? "right"
        : "left",
    });
    if (!there.success) return there;
    const from: IAutoMovieResolvedPose.IBody = lessAdded(
      added,
      there.value,
      before,
    ).bodies[0]!;
    const to: IAutoMovieResolvedPose.IBody = led.bodies.find(
      (one) => one.body === body,
    )!;
    const seconds: number = second - time.begin;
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
      });
      continue;
    }
    const way: number = to.values[freedom]! - from.values[freedom]!;
    let most: number | null = null;
    const value: number = knot.pose.bodies.find(
      (one) => one.body === body,
    )!.values[freedom]!;
    if ((isBeginStated || stands) && way !== 0) {
      const step: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> =
        time.share === null
          ? earliestShare(
              passes,
              time.peak,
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
    }
    arrivals.push({ body, freedom, way: Float64Array.of(way), seconds, most });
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
