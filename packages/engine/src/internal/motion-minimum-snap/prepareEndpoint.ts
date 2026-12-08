import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineMotionMinimumSnap } from "../../motion/AutoMovieEngineMotionMinimumSnap";

/** Preserve exact knot values and return fresh vectors on every read. */
export function prepareEndpoint(
  endpoints: readonly IAutoMovieVector3[],
  offset: number,
  snap: IAutoMovieVector3,
): () => AutoMovieEngineMotionMinimumSnap.IState {
  const position: IAutoMovieVector3 = { ...endpoints[offset]! };
  const velocity: IAutoMovieVector3 = { ...endpoints[offset + 1]! };
  const acceleration: IAutoMovieVector3 = { ...endpoints[offset + 2]! };
  const jerk: IAutoMovieVector3 = { ...endpoints[offset + 3]! };
  const fourth: IAutoMovieVector3 = { ...snap };
  return (): AutoMovieEngineMotionMinimumSnap.IState => ({
    position: { ...position },
    velocity: { ...velocity },
    acceleration: { ...acceleration },
    jerk: { ...jerk },
    snap: { ...fourth },
  });
}
