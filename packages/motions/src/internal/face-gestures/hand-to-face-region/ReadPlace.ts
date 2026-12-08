import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { Place } from "./Place";

export type ReadPlace = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => Place;
