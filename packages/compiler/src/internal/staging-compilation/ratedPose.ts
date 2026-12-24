import type { IAutoMovieResolvedPieces, IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";

import type { IArrival } from "./IArrival";
import type { IPosedTarget } from "./IPosedTarget";
import type { ITimed } from "./ITimed";
import { readPose } from "./readPose";

/**
 * Give a solved pose the rates from which those of the target depart as little as they can.
 *
 * Each freedom that comes to the target goes its own way in its own time, and all arrive at
 * the same place in their movement. Everything else moves as it does.
 *
 * @param product Rate at the target times the seconds, over the way.
 */
export function ratedPose(
  { passes, staging, schedule }: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { second, knot }: IPosedTarget,
  arrivals: readonly IArrival[],
  product: number,
): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    bodies: staging.bodies.keys(),
    second,
    side: second === schedule.seconds[0] ? "right" : "left",
  });
  if (!there.success) return there;
  return {
    success: true,
    value: {
      bodies: knot.pose.bodies.map((body): IAutoMovieResolvedPose.IBody => {
        const now: IAutoMovieResolvedPose.IBody | undefined = there.value.bodies.find((one) => one.body === body.body);
        let velocity: IAutoMovieResolvedPose.IBody["velocity"] = now?.velocity ?? {
          linear: { x: 0, y: 0, z: 0 },
          angular: { x: 0, y: 0, z: 0 },
        };
        const rates: Float64Array = now?.rates?.slice() ?? new Float64Array(body.values.length);
        for (const { body: number, freedom, way, seconds } of arrivals) {
          if (number !== body.body) continue;
          const rate = (component: number): number => (product * way[component]!) / seconds;
          if (freedom === "root")
            velocity = {
              linear: { x: rate(0), y: rate(1), z: rate(2) },
              angular: { x: rate(3), y: rate(4), z: rate(5) },
            };
          else rates[freedom] = rate(0);
        }
        return { ...body, velocity, rates };
      }),
    },
  };
}
