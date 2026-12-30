import type { IAutoMoviePartUse } from "@automovie/interface";

import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Length and inclination of one panel of a goal net between its supports. */
export function netSlope(
  run: IStandingBodies.Measure,
  rise: IStandingBodies.Measure,
): Pick<IAutoMoviePartUse, "draw" | "bindings"> {
  return {
    bindings: { run, rise },
    draw: {
      family: "goalNet",
      units: { run: "m", rise: "m", netLength: "m", netTilt: "degrees" },
      laws: {
        netLength: { type: "distance", offsets: ["rise", "run"] },
        netTilt: { type: "inclination", rise: "rise", run: "run" },
      },
    },
  };
}
