import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalProp } from "../../physics/dynamics/AutoMovieCorePhysicalProp";

/** End a slide that holds its release frame. */
export function slideAtRest(
  start: number,
  at: () => IAutoMovieMotionFrameSample,
): IAutoMovieResult.ISuccess<AutoMovieCorePhysicalProp.ISlidePlan, never> {
  return {
    success: true,
    value: {
      start,
      end: start,
      instants: [{ time: start, label: "rest" }],
      rest: start,
      at,
    },
  };
}
