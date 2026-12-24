import type { IAutoMovieEnvironmentWay } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";

/** The middle line of the steps from landing to landing, in the direction of the band. */
export function declareEscalatorWay(
  { id = "steps", lower, upper, runs, height }: AutoMovieArchetypeEscalator.IWayProps,
): IAutoMovieEnvironmentWay {
  return {
    id,
    from: lower,
    to: upper,
    points: [
      "lowerLanding", "lowerCurve", "inclineFoot", "inclineHead", "upperCurve", "upperLanding",
    ] satisfies AutoMovieArchetypeEscalator.Affordance[] as [string, string, ...string[]],
    direction: runs === "up" ? "from-to" : "to-from",
    ...(height === undefined ? {} : { height }),
  };
}
