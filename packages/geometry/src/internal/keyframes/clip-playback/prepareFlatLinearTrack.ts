import { canBlendDifference } from "../../animation-channels/linear-channels/canBlendDifference";

/**
 * Prepare a vector LINEAR track's reads between keys over its owned flat key
 * values of `width` components, last key at `last`, read at segment `lo`'s
 * `u`.
 *
 * Each component's difference to the next key and its blend choice are taken
 * once here. A finite pair whose difference overflows is weighted instead, as
 * `prepareLerpChannelValues` does, so both agree bit for bit. Three.js's
 * LinearInterpolant likewise reads both keys by stride offsets into one flat
 * array (7817146e973c, MIT, `src/math/interpolants/LinearInterpolant.js`).
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): reading two keys by
 * offsets into one array
 */
export function prepareFlatLinearTrack(
  owned: readonly number[],
  last: number,
  width: number,
): (u: number, lo: number) => number[] {
  const differences: Float64Array = new Float64Array(last * width);
  const weighted: Uint8Array = new Uint8Array(last * width);
  for (let i: number = 0; i < differences.length; ++i) {
    const start: number = owned[i]!;
    const end: number = owned[i + width]!;
    const difference: number = end - start;
    differences[i] = difference;
    weighted[i] = canBlendDifference(start, end, difference) ? 0 : 1;
  }
  return (u: number, lo: number): number[] => {
    const value: number[] = new Array(width);
    const base: number = lo * width;
    for (let c: number = 0; c < width; ++c) {
      const i: number = base + c;
      const start: number = owned[i]!;
      value[c] =
        weighted[i] === 0
          ? start + differences[i]! * u
          : (1 - u) * start + u * owned[i + width]!;
    }
    return value;
  };
}
