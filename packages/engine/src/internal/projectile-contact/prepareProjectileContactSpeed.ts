import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
  IAutoMovieProjectileFlight,
  IAutoMovieProjectileDragInterval,
} from "@automovie/interface";

import { AutoMovieEngineMotionBound } from "../../geometry/AutoMovieEngineMotionBound";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { prepareBallisticProjectileKinematics } from "../projectile-flight/prepareBallisticProjectileKinematics";
import { prepareProjectileDragFlight } from "../projectile-flight/prepareProjectileDragFlight";
import { prepareProjectileDragSearch } from "../projectile-flight/prepareProjectileDragSearch";

export function prepareProjectileContactSpeed(
  projectile: IAutoMovieProjectile,
  options: IAutoMovieProjectileFirstContact.IOptions,
  prepared?: (t: number) => IAutoMovieVector3,
  searchSpan?: IAutoMovieProjectileFirstContact.ISpan,
): (span: IAutoMovieProjectileFirstContact.ISpan) => number {
  const flight: IAutoMovieProjectileFlight | undefined =
    projectile.drag === undefined
      ? undefined
      : (projectile.flight ??
        prepareProjectileDragFlight(projectile));
  const flightBound: number | undefined = flight?.fastest;
  const reach: number =
    options.tail === undefined
      ? 0
      : AutoMovieEngineVector3.length(options.tail);
  const turning: number =
    projectile.attitude?.kind === "spin"
      ? ((Math.abs(projectile.attitude.rate) * Math.PI) / 180) * reach
      : 0;
  if (flightBound !== undefined && flightBound !== Infinity)
    return (): number => flightBound + turning;
  const drag: IAutoMovieProjectile.IDrag | undefined = projectile.drag;
  if (
    flight !== undefined &&
    drag?.wind !== undefined &&
    drag.coefficient !== 0 &&
    drag.area !== 0 &&
    drag.density !== 0
  ) {
    const windFlight: IAutoMovieProjectileFlight = flight;
    const flown: IAutoMovieProjectile = { ...projectile, flight: windFlight };
    function bound(span: IAutoMovieProjectileFirstContact.ISpan): number {
      if (span.end === Infinity)
        throw new RangeError(
          "wind-driven projectile contact requires a finite end",
        );
      const solved: IAutoMovieProjectileFlight =
        prepareProjectileDragSearch(flown, span.end)
          ?.flight ?? windFlight;
      return windFlightSpeed(solved, span) + turning;
    }
    if (searchSpan === undefined) return bound;
    const speed: number = bound(searchSpan);
    return (): number => speed;
  }
  // A drag-free flight has convex squared speed, even under nonzero gravity.
  const velocity: (t: number) => IAutoMovieVector3 =
    prepared ??
    (flight === undefined
      ? prepareBallisticProjectileKinematics(projectile).velocity
      : (t: number): IAutoMovieVector3 => flight.at(t).velocity);
  return (span: IAutoMovieProjectileFirstContact.ISpan): number =>
    Math.max(
      AutoMovieEngineVector3.length(velocity(span.start)),
      AutoMovieEngineVector3.length(velocity(span.end)),
    ) + turning;
}

/** Bound the velocity of the displayed position curve over a finite span. */
function windFlightSpeed(
  flight: IAutoMovieProjectileFlight,
  span: IAutoMovieProjectileFirstContact.ISpan,
): number {
  let speed: number = 0;
  let t: number = Math.max(0, span.start);
  while (t < span.end) {
    const interval: IAutoMovieProjectileDragInterval = flight.interval(t);
    const { start, end, startState, endState } = interval;
    if (end <= t)
      throw new RangeError("projectile drag interval does not advance");
    const first: IAutoMovieVector3 = startState.position;
    const last: IAutoMovieVector3 = endState.position;
    speed = Math.max(
      speed,
      AutoMovieEngineMotionBound.cubicHermiteSpeed(
        [0, 0, 0],
        AutoMovieEngineVector3.toTuple(startState.velocity),
        [last.x - first.x, last.y - first.y, last.z - first.z],
        AutoMovieEngineVector3.toTuple(endState.velocity),
        end - start,
      ),
    );
    t = end;
  }
  return speed;
}
