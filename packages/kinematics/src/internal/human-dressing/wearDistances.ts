import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IWearRequest } from "./IWearRequest";

export function wearDistances(
  part: IWearRequest,
): IAutoMovieResult<readonly [number, number], IAutoMovieCompilerFinding, null> {
  if (part.type === "gripOn") return { success: true, value: [0, 0] };
  const { setback, retreat = setback, prop } = part.props;
  if (
    typeof setback === "number" &&
    typeof retreat === "number" &&
    setback >= 0 &&
    retreat >= 0
  )
    return { success: true, value: [setback, retreat] };
  return motionFailure(
    "motion.dressing",
    "range",
    prop,
    "an approach and a withdrawal in metres, 0 or more",
    "The placement states a proportional or negative distance.",
  );
}
