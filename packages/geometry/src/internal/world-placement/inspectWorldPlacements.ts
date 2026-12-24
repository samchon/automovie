import type {
  IAutoMovieConstraintError,
  IAutoMovieWorldBounds,
  IAutoMovieWorldPlacement,
} from "@automovie/interface";

import { SUPPORT_TOLERANCE } from "../built-environment-limits/SUPPORT_TOLERANCE";
import { clipAxisAlignedInterval } from "../segment-geometry/clipAxisAlignedInterval";
import { prepareClosestPointOnSegmentXZ } from "../segment-geometry/segmentDistanceOperations";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { placementFinding } from "./placementFinding";
import { prepareSurfaceCarries } from "./prepareSurfaceCarries";

/** Collect the overlaps, missing supports, blocked routes and unreached landmarks. */
export function inspectWorldPlacements(
  input: IAutoMovieWorldPlacement.IInput,
): readonly IAutoMovieConstraintError[] {
  const { bodies, surfaces, routes, landmarks } = input;
  const errors: IAutoMovieConstraintError[] = [];

  bodies.forEach((body, index) => {
    for (const other of bodies.slice(index + 1))
      if (overlaps(body.bounds, other.bounds))
        errors.push(placementFinding(
          "physics", `$input.bodies[${index}]`, body.bounds, `No volume shared with "${other.id}"`,
          `"${body.id}" and "${other.id}" overlap.`,
          "Move one of the two until their boxes only touch.",
        ));
  });

  const carriers = surfaces.map((surface) =>
    prepareSurfaceCarries(surface, input.tolerance ?? SUPPORT_TOLERANCE),
  );
  bodies.forEach((body, index) => {
    if (!carriers.some((carries) => carries(body.bounds)))
      errors.push(placementFinding(
        "physics", `$input.bodies[${index}]`, body.bounds.min.y, "One surface below the whole footprint",
        `"${body.id}" floats, sinks in or stands beyond the edge of its surface.`,
        "Set its lowest height to that of a surface which holds its whole footprint.",
      ));
  });

  routes.forEach((route, index) => {
    for (const body of bodies)
      if (
        route.waypoints.some(
          (to, at, points) =>
            at > 0 &&
            clipAxisAlignedInterval<"x" | "z">(["x", "z"], points[at - 1]!, to, body.bounds, {
              vector: "endpoint",
              limit: 1,
              padding: route.width / 2,
              parallelTolerance: Number.EPSILON,
              parallelEquality: true,
              acceptsTouch: true,
            }) !== null,
        )
      )
        errors.push(placementFinding(
          "physics", `$input.routes[${index}]`, route.width, `A free width beside "${body.id}"`,
          `Route "${route.id}" is blocked by "${body.id}".`,
          "Lead the route around it, make the route narrower, or move what stands in it.",
        ));
  });

  const walkable = surfaces
    .filter((surface) => surface.walkable)
    .map((surface) => prepareSurfaceContainsPoint(surface.polygon));
  const segments = routes.flatMap((route) =>
    route.waypoints.slice(1).map((to, at) => ({
      halfWidth: route.width / 2,
      closest: prepareClosestPointOnSegmentXZ(route.waypoints[at]!, to),
    })),
  );
  landmarks.forEach((landmark, index) => {
    const { position, radius } = landmark;
    if (
      !walkable.some((contains) => contains(position)) &&
      !segments.some(({ halfWidth, closest }) => {
        const nearest = closest(position);
        return (
          Math.hypot(position.x - nearest.x, position.z - nearest.z) <=
          radius + halfWidth
        );
      })
    )
      errors.push(placementFinding(
        "physics", `$input.landmarks[${index}]`, position, "A walkable surface or a route within its radius",
        `Landmark "${landmark.id}" is reached from no walkable surface and no route.`,
        "Lead a route to it, or place it on a walkable surface.",
      ));
  });
  return errors;
}

/* Whether two boxes share volume; touching faces share none. */
function overlaps(a: IAutoMovieWorldBounds, b: IAutoMovieWorldBounds): boolean {
  return (["x", "y", "z"] as const).every(
    (axis) => a.min[axis] < b.max[axis] && a.max[axis] > b.min[axis],
  );
}
