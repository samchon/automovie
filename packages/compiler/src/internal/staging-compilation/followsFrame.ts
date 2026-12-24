import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * Whether physics can follow a frame in the state that it finds, from the links that carry it.
 *
 * It can where every rule between the frame and what is moved is a place beside or between others.
 *
 * @param isMoved Whether something that physics moves takes part in a frame.
 */
export function followsFrame(
  frame: IAutoMovieResolvedFrame,
  isMoved: (frame: IAutoMovieResolvedFrame) => boolean,
): boolean {
  if (frame.type !== "derived" || !isMoved(frame))
    return frame.type !==
    "loose";
  const { rule, of } = frame;
  if (rule.type === "offset")
    return rule.scatter === undefined &&
    followsFrame(of[0]!, isMoved);
  return rule.type === "between" &&
    rule.members.every(({ weight }, index) => weight === 0 || followsFrame(of[index]!, isMoved));
}
