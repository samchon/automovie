import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { performLayered } from "../layered-action/performLayered";
import type { Instant } from "./Instant";
import type { ICourtShot } from "./ICourtShot";
import { declareCourtShot } from "./declareCourtShot";

/** Jump, lift the held ball, release it toward its target and land. */
export function playCourtShot(
  context: IAutoMovieMotionHumanActionContext,
  shot: ICourtShot,
): ReturnType<typeof performLayered> {
  return performLayered<Instant>(context, declareCourtShot(shot));
}
