import type { IAutoMovieMotionTimePlacement } from "@automovie/interface";

/** Compose placements from source to middle to parent. */
export function composeTimePlacement(
  outer: IAutoMovieMotionTimePlacement,
  inner: IAutoMovieMotionTimePlacement,
): IAutoMovieMotionTimePlacement {
  return {
    offset: outer.offset + outer.scale * inner.offset,
    scale: outer.scale * inner.scale,
  };
}
