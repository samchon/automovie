import type { IAutoMovieProjectile, IAutoMovieProjectileFirstContact, IAutoMovieVector3, IAutoMovieProjectileFlight } from "@automovie/interface";
import { prepareBallisticProjectileKinematics } from "../projectile-flight/prepareBallisticProjectileKinematics";
import { prepareProjectileDragFlight } from "../projectile-flight/prepareProjectileDragFlight";
import { prepareProjectileDragSearch } from "../projectile-flight/prepareProjectileDragSearch";
import { length } from "../vectors/vector3";
import { windFlightSpeed } from "./windFlightSpeed";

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
      : length(options.tail);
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
      length(velocity(span.start)),
      length(velocity(span.end)),
    ) + turning;
}
