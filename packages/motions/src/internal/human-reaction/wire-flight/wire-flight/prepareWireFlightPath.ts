import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWireFlight,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { prepareWireFlightRoute } from "../prepareWireFlightRoute";
import type { IWireFlightRoute } from "../wire-flight-route/IWireFlightRoute";
import type { IWireFlightPath } from "./IWireFlightPath";

/**
 * Admit a wire flight's route from the entry through its waypoints to its
 * end.
 * Parameter seconds: The flight's seconds.
 * Parameter entry: The entry posture: its root and heading.
 * Parameter via: The waypoints.
 * Parameter to: The end.
 * Parameter route: How the root travels between the points.
 * Parameter hold: Whether the flight hovers in place.
 * Returns: The route.
 * When the flight takes no time, a hover moves, or a travel has no length.
 */
export function prepareWireFlightPath(
  seconds: number,
  entry: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  via: readonly IAutoMovieVector3[],
  to: IAutoMovieVector3,
  route: IAutoMovieMotionHumanWireFlight.Route = "polyline",
  hold: boolean = false,
): IWireFlightPath {
  if (seconds <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "duration",
      value: seconds,
      feasible: {
        kind: "range",
        unit: "s",
        minimum: 0,
        maximum: null,
      },
      reason: "a flight takes a positive time",
      fix: "give a positive flight time",
    });
  const points: IAutoMovieVector3[] = [entry.root, ...via, to];
  const travel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    to,
    entry.root,
  );
  if (hold) {
    if (via.length > 0 || AutoMovieEngineVector3.length(travel) > 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: to,
        reason: "a hover holds the root where the flight starts",
        fix: "give the start as `to` with no waypoints, or omit `hold` to travel",
      });
    return {
      points,
      lengths: points.map((): number => 0),
      total: 0,
      travel,
      heading: entry.yaw,
      at: (): IAutoMovieVector3 => entry.root,
    };
  }
  const sampled: IWireFlightRoute = prepareWireFlightRoute(
    points,
    route,
  );
  if (sampled.total <= 1e-6)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: "the start",
      feasible: {
        kind: "alternatives",
        values: ["a point away from the start", "hold: true"],
      },
      reason: "a flight route has a length",
      fix: "give an end or a waypoint away from where the body stands, or set `hold` to hover in place",
    });
  return {
    points,
    lengths: sampled.lengths,
    total: sampled.total,
    travel,
    heading:
      Math.hypot(travel.x, travel.z) > 1e-6
        ? (Math.atan2(travel.x, travel.z) * 180) / Math.PI
        : entry.yaw,
    at: sampled.at,
  };
}
