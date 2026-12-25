import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingVelocity,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rateAlong } from "../joint-keeping/rateAlong";
import type { IArrival } from "./IArrival";

/**
 * Take as much of the asked speed as every freedom with a stated begin can bring.
 *
 * All rates between those without the speed and those with it keep what is held, because the
 * rows of the rates are linear. So one share lowers the speed and turns nothing. A freedom
 * that is too fast even without the speed is cut to its bound, and the check of the movement
 * finds what that breaks.
 *
 * @param still The pose with the speed 0.
 * @param asked The same pose with the asked speed.
 */
export function mixRates(
  still: IAutoMovieResolvedPose,
  asked: IAutoMovieResolvedPose,
  arrivals: readonly IArrival[],
): IAutoMovieResolvedPose {
  let share: number = 1;
  for (const one of arrivals) {
    if (one.most === null) continue;
    const from: number = rateAlong(still, one);
    const to: number = rateAlong(asked, one);
    if (from <= one.most && to > one.most)
      share = Math.min(share, (one.most - from) / (to - from));
  }
  const mix = (a: number, b: number): number => a + share * (b - a);
  const between = (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.addScaled(
      a,
      AutoMovieGeometryVector3.subtract(b, a),
      share,
    );
  return {
    bodies: asked.bodies.map((body): IAutoMovieResolvedPose.IBody => {
      const other: IAutoMovieResolvedPose.IBody = still.bodies.find((one) => one.body === body.body)!;
      const velocity: Required<IAutoMovieStagingVelocity> | null =
        body.velocity === null || other.velocity === null
          ? body.velocity
          : {
              linear: between(other.velocity.linear, body.velocity.linear),
              angular: between(other.velocity.angular, body.velocity.angular),
            };
      if (body.rates === null || other.rates === null)
        return { ...body, velocity };
      const rates: Float64Array = body.rates.map((rate, coordinate) => mix(other.rates![coordinate]!, rate));
      for (const { body: number, freedom, way, most } of arrivals)
        if (number === body.body && freedom !== "root" && most !== null)
          rates[freedom] = way[0]! > 0 ? Math.min(rates[freedom]!, most) : Math.max(rates[freedom]!, -most);
      return { ...body, velocity, rates };
    }),
  };
}
