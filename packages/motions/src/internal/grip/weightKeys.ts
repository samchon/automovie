import { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";

/**
 * A weight's stop keys through its points; a point at or before the one
 * before it takes that one's place, so a rise or fall of no length is a step.
 */
export function weightKeys(
  points: readonly { time: number; value: number }[],
): AutoMovieEngineMotionKeyCurve.IKey[] {
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [];
  for (const { time, value } of points) {
    if (keys.length !== 0 && time <= keys[keys.length - 1]!.time) keys.pop();
    keys.push({ type: "stop", time, value });
  }
  return keys;
}
