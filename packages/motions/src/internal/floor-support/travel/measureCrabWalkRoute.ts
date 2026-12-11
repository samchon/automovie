import type { IAutoMovieMotionError, IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { ICrabWalkRoute } from "./ICrabWalkRoute";
import { countCrabWalkCycles } from "./countCrabWalkCycles";

/** Measure the horizontal route before laying out its contact times. */
export function measureCrabWalkRoute(
  to: IAutoMovieVector3,
  stature: number,
): IAutoMovieResult<ICrabWalkRoute, IAutoMovieMotionError, null> {
  const distance: number = Math.hypot(to.x, to.z);
  if (!Number.isFinite(distance))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "to",
      value: to,
      reason: "the crab walk needs a finite horizontal displacement",
      fix: "give finite X and Z distances in metres",
    });
  return { success: true, value: { distance, cycles: countCrabWalkCycles(distance, stature) } };
}
