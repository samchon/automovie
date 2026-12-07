import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../../../law/AutoMovieMotionHumanRefusal";

export function velocityRefusal(value: IAutoMovieVector3, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "velocity",
    value,
    reason,
    fix: "give both soles the body's tangential velocity on the same plane within the film's refinement",
  });
}
