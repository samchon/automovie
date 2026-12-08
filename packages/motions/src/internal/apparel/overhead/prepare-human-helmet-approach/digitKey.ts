import { type AutoMovieEngineMotionKeyCurve } from "@automovie/engine";

/** A stopped vector key holding a digit's triple at a time. */
export function digitKey(
  time: number,
  [x, y, z]: readonly [number, number, number],
): AutoMovieEngineMotionKeyCurve.IVectorKey {
  return { type: "stop", time, value: { x, y, z } };
}
