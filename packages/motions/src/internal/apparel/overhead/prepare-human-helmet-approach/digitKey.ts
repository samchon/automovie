import { type AutoMovieCoreMotionKeyCurve } from "@automovie/core";

/** A stopped vector key holding a digit's triple at a time. */
export function digitKey(
  time: number,
  [x, y, z]: readonly [number, number, number],
): AutoMovieCoreMotionKeyCurve.IVectorKey {
  return { type: "stop", time, value: { x, y, z } };
}
