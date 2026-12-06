import { canBlendDifference } from "../../animation-channels/linear-channels/canBlendDifference";

/**
 * Prepare a vector LINEAR track's reads strictly between its first and last
 * keys, over flat key values of `width` components.
 *
 * Each component's difference to the next key is taken once here. A finite
 * pair whose difference overflows is weighted instead, as
 * `prepareLerpChannelValues` does, so both agree bit for bit. Three.js's
 * LinearInterpolant likewise reads both keys by stride offsets into one flat
 * array (55ac1a2, MIT, `src/math/interpolants/LinearInterpolant.js`).
 */
export function prepareLinearTrackInterior(
  values: readonly number[],
  width: number,
  times: readonly number[],
  spans: ArrayLike<number>,
): (t: number, segment: number) => number[] {
  const differences: Float64Array = new Float64Array(values.length - width);
  const weighted: Uint8Array = new Uint8Array(differences.length);
  for (let i: number = 0; i < differences.length; ++i) {
    const start: number = values[i]!;
    const end: number = values[i + width]!;
    const difference: number = end - start;
    differences[i] = difference;
    weighted[i] = canBlendDifference(start, end, difference) ? 0 : 1;
  }
  return (t: number, segment: number): number[] => {
    const u: number = (t - times[segment]!) / spans[segment]!;
    const base: number = segment * width;
    const value: number[] = new Array(width);
    for (let c: number = 0; c < width; ++c) {
      const start: number = values[base + c]!;
      value[c] =
        weighted[base + c] === 0
          ? start + differences[base + c]! * u
          : (1 - u) * start + u * values[base + width + c]!;
    }
    return value;
  };
}
