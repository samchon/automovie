import { blendScalar } from "./linear-channels/blendScalar";

/**
 * Interpolate admitted channel arrays of equal width without mutating them.
 */
export function lerpChannelValues(
  a: number[],
  b: number[],
  t: number,
): number[] {
  return a.map((start: number, index: number): number =>
    blendScalar(start, b[index]!, t),
  );
}

export { prepareLerpChannelValues } from "./linear-channels/prepareLerpChannelValues";
