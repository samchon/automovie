import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/** Whether a frame asks for the motion before the corrections, as `laidFrame` writes it. */
export function isLaidFrame(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "derived" &&
    frame.rule.type === "base" &&
    frame.rule.without === undefined &&
    frame.rule.frame.type === "body" &&
    frame.rule.frame.body === "";
}
