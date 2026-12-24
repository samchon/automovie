import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionTrajectory as Motion } from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";

// A constant heading translates a steady course exactly. Each companion
// keeps the leader's world speed but fits its own cadence and limb lengths.
// Nested offsets compose from the innermost leader out, with no recursion.
export function prepareCompanionRoute(course: Course) {
  const places: Extract<Course, { type: "beside" | "hitched" }>[] = [];
  const seen = new Set<Course>();
  let path = course;
  while ("type" in path) {
    if (seen.has(path)) return null;
    seen.add(path);
    places.push(path);
    const { leader } = path;
    if (leader.type === "legged") path = leader.trajectory;
    else if (leader.type === "vehicle" && leader.guide.type === "trajectory" &&
        leader.guide.trajectory.kind !== "timed") path =
          leader.guide.trajectory;
    else if (leader.type === "entity" && leader.course?.type === "trajectory" &&
        leader.course.trajectory.kind !== "timed") path =
          leader.course.trajectory;
    else return null;
  }
  if (
    !places.length ||
    path.legs.some((leg) => leg.kind !== "straight" || leg.reverse)
  )
    return null;
  const { heading } = path.start;
  const angle = heading * Q.DEG2RAD;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const start = path.time ?? 0;
  let { x, z } = path.start;
  let delay = 0;
  for (const place of places.reverse()) {
    const hitch = place.type === "hitched";
    if (hitch && (!(place.spacing > 0) || !(place.length >= 0))) return null;
    if (!hitch) {
      if (
        !((place.delay ??
        0) >=
        0) ||
        (place.reversal &&
        !place.reversal.about.length)
      )
        return null;
      delay += place.delay ?? 0;
    }
    const lateral = hitch ? place.spacings * place.spacing : place.offset.x;
    const ahead = hitch
      ? place.ranks * place.length + place.ahead
      : place.offset.z;
    const world = !hitch && place.frame === "world";
    x += world ? lateral : lateral * cos + ahead * sin;
    z += world ? ahead : ahead * cos - lateral * sin;
  }
  const time = start + delay;
  if (![x, z, time].every(Number.isFinite) || (delay &&
    !(time >
    start)))
    return null;
  const trajectory: Motion.ITrajectory = {
    ...path,
    time,
    start: { x, z, heading },
  };
  return { trajectory, start, delay };
}

type Course = Extract<IEntityClock["source"], { type: "legged" }>["trajectory"];
