import { AutoMovieCoreMotionTrajectoryPlanner } from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

import type { MovementResult } from "./MovementResult";
import { refuseMovement } from "./refuseMovement";

/**
 * Translate a planned route to a follower's start before planning footfalls.
 * World offsets translate every point equally. The pole's local axes also
 * give a constant translation on straight level legs, as in the straight
 * case of EquineTeamTrajectory. A curved parallel path needs its own speeds.
 */
export function planLeggedFormation(
  place: Exclude<IAutoMovieMotionMovementLegged["trajectory"], IAutoMovieMotionTrajectory.IPlan>,
  location: IAutoMovieErrorLocation,
): MovementResult<IAutoMovieMotionTrajectory.IPlan> {
  function refuse(reason: string): MovementResult<IAutoMovieMotionTrajectory.IPlan> {
    return refuseMovement({
      kind: "type",
      path: "$input.trajectory",
      value: place,
      expected: "a constant offset from a planned route",
      reason,
      fix: "Give the follower its own planned trajectory.",
      location,
    }, null);
  }
  const { leader } = place;
  const plan = leader.type === "legged"
    ? leader.trajectory
    : leader.type === "vehicle" && leader.guide.type === "trajectory"
      ? leader.guide.trajectory
      : undefined;
  if (plan === undefined || "leader" in plan)
    return refuse("The leader needs a direct trajectory plan.");
  if (place.type === "beside" && place.reversal !== undefined)
    return refuse("A planted reversal needs a separate footfall plan.");
  const delay: number = place.type === "beside" ? place.delay ?? 0 : 0;
  const { x, z } = place.type === "hitched"
    ? { x: place.spacings * place.spacing, z: place.ranks * place.length + place.ahead }
    : place.offset;
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(delay) || delay < 0)
    return refuse("The offset must be finite and the delay finite and nonnegative.");
  const world: boolean = place.type === "beside" && place.frame === "world";
  const route = plan.trajectory;
  if (route.kind === "timed")
    return refuse("Timed samples have no leg speed profile for footfall planning.");
  if (!world && route.legs.some((leg) => leg.kind !== "straight" || (leg.rise ?? 0) !== 0))
    return refuse("A turn or grade needs a separate parallel route and speed profile.");
  const heading: number = world ? 0 : route.start.heading * Math.PI / 180;
  const cosine: number = Math.cos(heading);
  const sine: number = Math.sin(heading);
  return AutoMovieCoreMotionTrajectoryPlanner.plan({
    ...route,
    time: (route.time ?? 0) + delay,
    start: {
      ...route.start,
      x: route.start.x + cosine * x + sine * z,
      z: route.start.z + cosine * z - sine * x,
    },
  });
}
