import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * Numbers of the bodies that move a frame at its own second.
 *
 * One that stays where it was at another second is moved by none, although it is read from
 * bodies.
 */
export function ownersOfFrame(
  frame: IAutoMovieResolvedFrame,
): readonly number[] {
  if (frame.type !== "derived") return frame.body === -1 ? [] : [frame.body];
  return frame.rule.type === "held"
    ? []
    : [...frame.bodies, ...frame.of.flatMap(ownersOfFrame)];
}
