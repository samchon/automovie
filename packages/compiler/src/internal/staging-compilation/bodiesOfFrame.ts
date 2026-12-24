import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/** Numbers of the bodies whose pose a frame is read from. The world is none of them. */
export function bodiesOfFrame(
  frame: IAutoMovieResolvedFrame,
): readonly number[] {
  if (frame.type === "derived")
    return [...frame.bodies, ...frame.of.flatMap(bodiesOfFrame)];
  return frame.body === -1 ? [] : [frame.body];
}
