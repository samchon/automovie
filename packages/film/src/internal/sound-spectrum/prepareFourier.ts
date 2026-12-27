import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IFourier } from "./IFourier";

/**
 * Prepare the iterative radix-2 decimation-in-time Fast Fourier Transform of
 * the smallest power of two that holds `length`.
 *
 * @reference [Cooley and Tukey (1965), "An Algorithm for the Machine Calculation of Complex Fourier Series"](https://doi.org/10.1090/S0025-5718-1965-0178586-1):
 *   radix-2 decimation-in-time FFT with bit-reversal permutation
 */
export function prepareFourier(length: number): IFourier {
  let size: number = 2;
  while (size < length) size *= 2;
  const cosine: Float64Array = new Float64Array(size / 2);
  const sine: Float64Array = new Float64Array(size / 2);
  for (let k: number = 0; k < cosine.length; ++k) {
    cosine[k] = AutoMovieGeometryMath.cos((2 * Math.PI * k) / size);
    sine[k] = -AutoMovieGeometryMath.sin((2 * Math.PI * k) / size);
  }
  // Precompute bit-reversal index pairs so each forward call runs scalar swaps
  // with zero temporary array allocations.
  const rawSwaps: Uint32Array = new Uint32Array(size);
  let swapLength: number = 0;
  for (let i: number = 1, j: number = 0; i < size; ++i) {
    let bit: number = size >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i >= j) continue;
    rawSwaps[swapLength++] = i;
    rawSwaps[swapLength++] = j;
  }
  const swapPairs: Uint32Array = rawSwaps.subarray(0, swapLength);
  // `size` is a power of two, so `1 / size` is exact in binary64 and
  // multiplying by `invSize` is bit-identical to dividing by `size`.
  const invSize: number = 1 / size;

  function forward(re: Float64Array, im: Float64Array): void {
    // Each sample goes to the place whose binary digits are its own reversed.
    for (let p: number = 0; p < swapLength; p += 2) {
      const i: number = swapPairs[p]!;
      const j: number = swapPairs[p + 1]!;
      const tr: number = re[i]!;
      re[i] = re[j]!;
      re[j] = tr;
      const ti: number = im[i]!;
      im[i] = im[j]!;
      im[j] = ti;
    }
    for (let half: number = 1; half < size; half *= 2) {
      const span: number = 2 * half;
      const step: number = size / span;
      for (let start: number = 0; start < size; start += span)
        for (let k: number = 0; k < half; ++k) {
          const a: number = start + k;
          const b: number = a + half;
          const tw: number = k * step;
          const c: number = cosine[tw]!;
          const s: number = sine[tw]!;
          const rb: number = re[b]!;
          const ib: number = im[b]!;
          const ra: number = re[a]!;
          const ia: number = im[a]!;
          const x: number = rb * c - ib * s;
          const y: number = rb * s + ib * c;
          re[b] = ra - x;
          im[b] = ia - y;
          re[a] = ra + x;
          im[a] = ia + y;
        }
    }
  }

  return {
    size,
    forward,
    inverse: (re: Float64Array, im: Float64Array): void => {
      // Exchanging the two parts conjugates the kernel.
      forward(im, re);
      for (let i: number = 0; i < size; ++i) {
        re[i] = re[i]! * invSize;
        im[i] = im[i]! * invSize;
      }
    },
  };
}
