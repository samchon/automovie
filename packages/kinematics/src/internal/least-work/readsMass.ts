import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/** Whether a frame lies on a common mass or is made of one that does. */
export function readsMass(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "derived" &&
    (frame.rule.type === "mass" ||
    frame.of.some(readsMass));
}
