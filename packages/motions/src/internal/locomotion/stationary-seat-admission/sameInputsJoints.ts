import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { sameInputsRecord as record } from "./sameInputsRecord";

export function sameInputsJoints(
  p: IAutoMovieMotionHumanPosture["joints"],
  q: IAutoMovieMotionHumanPosture["joints"],
): boolean {
  return (
    record(
      p,
      q,
      (u, v) => Object.is(u[0], v[0]) && Object.is(u[1], v[1]) && Object.is(u[2], v[2]),
    )
  );
}
