import type { IAutoMovieVector3 } from "@automovie/interface";
import { createHumanMotionAbort, type HumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";


export function velocityRefusal(value: IAutoMovieVector3, reason: string): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "base",
    axis: "velocity",
    value,
    reason,
    fix: "give both soles the body's tangential velocity on the same plane within the film's refinement",
  });
}
