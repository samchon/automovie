import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * Tell which body and link `frame` rides rigidly on over `[at, ...]`, or `null` when it moves by
 * joints, loose parts, or multiple live bodies:
 * - a fixed frame on a body link,
 * - a constant `offset` from a rigid link frame, or
 * - a `carried` frame whose `to` rides rigidly on a link while `frame` (`of[0]`) and `from`
 *   (`of[1]`) are constant snapshots (world frames or `held` frames frozen at or before `at`).
 */
export function rigidFrameLink(
  frame: IAutoMovieResolvedFrame,
  seconds?: Float64Array,
  at?: number,
): { readonly body: number; readonly link: number } | null {
  if (frame.type === "fixed")
    return frame.body === -1 ? null : { body: frame.body, link: frame.link };
  if (frame.type !== "derived") return null;
  if (frame.rule.type === "offset")
    return rigidFrameLink(frame.of[0]!, seconds, at);
  if (frame.rule.type === "carried")
    return isFrozenFrame(frame.of[0]!, seconds, at) &&
      isFrozenFrame(frame.of[1]!, seconds, at)
      ? rigidFrameLink(frame.of[2]!, seconds, at)
      : null;
  return null;
}

/** Whether a frame is constant for all seconds `>= at` (made strictly from world frames and `held` snapshots at or before `at`). */
function isFrozenFrame(
  frame: IAutoMovieResolvedFrame,
  seconds?: Float64Array,
  at?: number,
): boolean {
  if (frame.type === "fixed") return frame.body === -1;
  if (frame.type !== "derived") return false;
  if (frame.rule.type === "held")
    return seconds === undefined ||
      at === undefined ||
      seconds[frame.moment]! <= at;
  if (
    frame.bodies.length === 0 &&
    (frame.rule.type === "offset" ||
      frame.rule.type === "aligned" ||
      frame.rule.type === "carried" ||
      frame.rule.type === "between" ||
      frame.rule.type === "aimed")
  )
    return frame.of.every((inner) => isFrozenFrame(inner, seconds, at));
  return false;
}
