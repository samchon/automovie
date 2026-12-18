import type { IAutoMovieVector3 } from "@automovie/interface";

import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";

/** Refuse a bout whose bed is not a separately placed movable rigid prop. */
export function refuseFlightBounceBed(
  reason: string,
  time: number,
  point?: IAutoMovieVector3,
): ReturnType<typeof refuseHumanMotion> {
  return refuseHumanMotion(
    {
      kind: "affordance",
      axis: "bed",
      value: null,
      reason,
      fix: "name a separately placed movable rigid bed",
    },
    time,
    point,
  );
}
