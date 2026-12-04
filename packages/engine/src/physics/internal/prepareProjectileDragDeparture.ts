import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileDragInterval,
  IAutoMovieProjectileFlight,
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import { binary64SumProductsSign } from "../../internal/binary64/binary64SumProductsSign";
import { ProjectileDragFlightImplementation } from "./ProjectileDragFlightImplementation";

/*
 * Prepare the search for a clear witness only across certified outward Hermite
 * intervals.
 * Parameter normal: Fixed plane's unit outward normal.
 * Parameter projectile: The already admitted launch with quadratic drag.
 * Returns: The reader of its resolved initial fixed-plane episode and actual gap
 * reader: an actual positive-gap witness before any certified new entry, or no
 * certificate.
 */
export function prepareProjectileDragDeparture(
  normal: IAutoMovieVector3,
  projectile: IAutoMovieProjectile,
): (
  contact: IAutoMovieResolveContactEvents.IInitialContact,
) => IAutoMovieResolveContactEvents.IDeparture | undefined {
  const prepared: IDragFlight = prepareDragFlight(projectile);
  return (
    contact: IAutoMovieResolveContactEvents.IInitialContact,
  ): IAutoMovieResolveContactEvents.IDeparture | undefined => {
    // A launch no flight reads is refused where its contact is judged.
    if (prepared.flight === undefined) throw prepared.refusal;
    const { flight } = prepared;
    let t: number = contact.start;
    while (t < contact.end) {
      const interval: IAutoMovieProjectileDragInterval = flight.interval(t);
      const width: number = interval.end - interval.start;
      const end: number = Math.min(contact.end, interval.end);
      if (width === Infinity || width <= 0 || end <= t) return undefined;
      const first: number[][] = [];
      const middle: number[][] = [];
      const last: number[][] = [];
      for (const axis of ["x", "y", "z"] as const) {
        first.push([normal[axis], interval.startState.velocity[axis]]);
        last.push([normal[axis], interval.endState.velocity[axis]]);
        middle.push(
          [3, normal[axis], interval.endState.position[axis]],
          [-3, normal[axis], interval.startState.position[axis]],
          [-width, normal[axis], interval.startState.velocity[axis]],
          [-width, normal[axis], interval.endState.velocity[axis]],
        );
      }
      for (const terms of [first, middle, last]) {
        const sign: -1 | 0 | 1 | undefined = binary64SumProductsSign(terms);
        if (sign === undefined || sign < 0) return undefined;
      }
      const gap: number = contact.at(end);
      if (gap > 0) return { kind: "clearance", time: end };
      t = end;
    }
    return undefined;
  };
}

/*
 * A launch's flight, or the refusal of it.
 */
type IDragFlight =
  | { flight: IAutoMovieProjectileFlight }
  | { flight: undefined; refusal: unknown };

/*
 * The launch's own flight, else the one solved for it.
 */
function prepareDragFlight(projectile: IAutoMovieProjectile): IDragFlight {
  try {
    return {
      flight:
        projectile.flight ??
        ProjectileDragFlightImplementation.prepareProjectileDragFlight(
          projectile,
        ),
    };
  } catch (refusal: unknown) {
    return { flight: undefined, refusal };
  }
}
