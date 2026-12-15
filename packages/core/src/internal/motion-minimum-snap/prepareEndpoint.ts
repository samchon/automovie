import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreMotionMinimumSnap } from "../../motion/interpolation/AutoMovieCoreMotionMinimumSnap";

/** Preserve exact knot values and return fresh vectors on every read. */
export function prepareEndpoint(
  endpoints: readonly IAutoMovieVector3[],
  offset: number,
  snap: IAutoMovieVector3,
): () => AutoMovieCoreMotionMinimumSnap.IState {
  const position: IAutoMovieVector3 = { ...endpoints[offset]! };
  const velocity: IAutoMovieVector3 = { ...endpoints[offset + 1]! };
  const acceleration: IAutoMovieVector3 = { ...endpoints[offset + 2]! };
  const jerk: IAutoMovieVector3 = { ...endpoints[offset + 3]! };
  const fourth: IAutoMovieVector3 = { ...snap };
  return (): AutoMovieCoreMotionMinimumSnap.IState => ({
    position: { ...position },
    velocity: { ...velocity },
    acceleration: { ...acceleration },
    jerk: { ...jerk },
    snap: { ...fourth },
  });
}
