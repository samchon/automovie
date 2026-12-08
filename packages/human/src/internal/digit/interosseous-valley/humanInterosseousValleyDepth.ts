import type { IAutoMovieHumanInterosseousValley } from "@automovie/interface";

import { humanHandWindowBump } from "../../hand/hand-window/humanHandWindowBump";
import { HUMAN_INTEROSSEOUS_VALLEY_DEPTH_SHARE } from "./HUMAN_INTEROSSEOUS_VALLEY_DEPTH_SHARE";

/**
 * How far the skin sinks into the valley at a place across the hand and a
 * share along the metacarpal, mm toward the palm.
 *
 * @param input The valley's inputs.
 * @param b Place across the hand, mm.
 * @param along Share of the way along the metacarpal, 0 at its base and 1 at its head.
 */
export function humanInterosseousValleyDepth(
  input: IAutoMovieHumanInterosseousValley.IInput,
  b: number,
  along: number,
): number {
  const mid: number = (input.towardThumb + input.towardLittleFinger) / 2;
  const half: number =
    Math.abs(input.towardThumb - input.towardLittleFinger) / 2;
  const ramp: number = Math.min(1, Math.max(0, along));
  return (
    HUMAN_INTEROSSEOUS_VALLEY_DEPTH_SHARE *
    input.radius *
    ramp *
    ramp *
    (3 - 2 * ramp) *
    humanHandWindowBump((b - mid) / half).value
  );
}
