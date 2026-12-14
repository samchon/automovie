import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileDragInterval,
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import type { IProjectileDragDepartureDragFlight } from "./IProjectileDragDepartureDragFlight";
import { prepareDragFlight } from "./prepareDragFlight";

/**
 * Prepare the search for a clear witness only across certified outward Hermite
 * intervals.
 * @param normal Fixed plane's unit outward normal.
 * @param projectile The already admitted launch with quadratic drag.
 * @returns The reader of its resolved initial fixed-plane episode and actual gap
 * reader: an actual positive-gap witness before any certified new entry, or no
 * certificate.
 */
export function prepareProjectileDragDeparture(
  normal: IAutoMovieVector3,
  projectile: IAutoMovieProjectile,
): (
  contact: IAutoMovieResolveContactEvents.IInitialContact,
) => IAutoMovieResolveContactEvents.IDeparture | undefined {
  const prepared: IProjectileDragDepartureDragFlight = prepareDragFlight(
    projectile,
  );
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
