import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/** Whether a frame is read from the points of a loose part, also through others. */
export function isOnLoose(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "loose" ||
    (frame.type === "derived" &&
    frame.of.some(isOnLoose));
}
