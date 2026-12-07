import type {
  IAutoMovieMotionHumanWireFlight,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCurve } from "./prepare-wire-flight-route/prepareCurve";
import { preparePolyline } from "./prepare-wire-flight-route/preparePolyline";
import type { IWireFlightRoute } from "./wire-flight-route/IWireFlightRoute";

/**
 * A wire flight's route by arc length.
 *
 * It is straight between its points, or one centripetal Catmull-Rom curve
 * through every point. Centripetal knots (alpha 1/2) keep it free of cusps
 * and self-intersections within a segment (Yuksel, Schaefer and Keyser 2011,
 * Computer-Aided Design 43:747), evaluated by the Barry-Goldman pyramid (Barry
 * and Goldman 1988, SIGGRAPH 22:199). The curve passes each authored point
 * exactly and declares no other bound.
 */
export function prepareWireFlightRoute(
  points: readonly IAutoMovieVector3[],
  route: IAutoMovieMotionHumanWireFlight.Route,
): IWireFlightRoute {
  return route === "curve" ? prepareCurve(points) : preparePolyline(points);
}
