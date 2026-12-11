import { AutoMovieEngineNavigationMesh, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieMotionHumanNavigation } from "../../authoring/AutoMovieMotionHumanNavigation";

/** Bind the walkable prefix and stop before any separately authored crossing. */
export function readHumanWalkPath(
  props: AutoMovieMotionHumanNavigation.IWalkPath,
): AutoMovieMotionHumanNavigation.IWalkPathResult {
  const prepared = "route" in props.mesh
    ? { success: true as const, value: props.mesh, warnings: undefined }
    : AutoMovieEngineNavigationMesh.prepare(props.mesh);
  if (!prepared.success)
    return { ...prepared, value: { type: "unavailable", origin: props.from } };
  if (prepared.value === null)
    throw new Error("An admitted navigation mesh must provide its route reader.");
  const routed = prepared.value.route(props.from, props.to);
  const warnings = [...(prepared.warnings ?? []), ...(routed.warnings ?? [])];
  const notices = warnings.length === 0 ? {} : { warnings };
  if (routed.value.type === "unavailable") {
    if (routed.success)
      throw new Error("An admitted route must provide a traversable path.");
    return { success: false, value: routed.value, errors: routed.errors, ...notices };
  }
  const route: AutoMovieEngineNavigationMesh.IRoute = routed.value.route;
  const origin: IAutoMovieVector3 | undefined = route.waypoints[0];
  if (origin === undefined)
    throw new Error("A prepared navigation route has no starting waypoint");
  const errors: AutoMovieMotionHumanNavigation.PathError[] = routed.success ? [] : [...routed.errors];
  const crossing = route.links[0];
  if (crossing !== undefined) {
    const point = route.waypoints[crossing.waypoint];
    if (point === undefined || crossing.waypoint + 1 >= route.waypoints.length)
      throw new Error("A prepared navigation crossing has no complete waypoint segment");
    errors.push({
      domain: "route",
      kind: "unavailable",
      severity: "error",
      path: "$input.links",
      value: crossing.link,
      expected: "an ordinary walking route or a separate crossing action",
      reason: `The route reaches the separately authored crossing "${crossing.link}".`,
      fix: "Stage the crossing separately after the walking approach.",
      location: { point },
    });
  }
  const [first, ...rest] = route.waypoints.slice(1, crossing === undefined ? undefined : crossing.waypoint + 1);
  const moves: boolean = crossing === undefined
    ? route.length > 0
    : first !== undefined && [first, ...rest].some((point) => AutoMovieEngineVector3.distance(origin, point) > 0);
  if (first === undefined || !moves) {
    if (errors.length === 0)
      errors.push({
        domain: "route",
        kind: "unavailable",
        severity: "error",
        path: "$input.path",
        value: route.length,
        expected: "positive walking distance in metres",
        reason: "The walking route begins and ends at the same point.",
        fix: "Give the walk a different destination or stage a standing hold.",
        location: { point: origin },
      });
    return { success: false, value: { type: "unavailable", origin }, errors, ...notices };
  }
  const value: AutoMovieMotionHumanNavigation.IPath = { origin, waypoints: [first, ...rest] };
  return errors.length === 0
    ? { success: true, value: { type: "complete", route: value }, ...notices }
    : { success: false, value: { type: "partial", route: value }, errors, ...notices };
}
