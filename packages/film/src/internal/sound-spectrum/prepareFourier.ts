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

  function forward(re: Float64Array, im: Float64Array): void {
    // Each sample goes to the place whose binary digits are its own reversed.
    for (let i: number = 1, j: number = 0; i < size; ++i) {
      let bit: number = size >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i >= j) continue;
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
    for (let half: number = 1; half < size; half *= 2) {
      const step: number = size / (2 * half);
      for (let start: number = 0; start < size; start += 2 * half)
        for (let k: number = 0; k < half; ++k) {
          const a: number = start + k;
          const b: number = a + half;
          const c: number = cosine[k * step]!;
          const s: number = sine[k * step]!;
          const x: number = re[b]! * c - im[b]! * s;
          const y: number = re[b]! * s + im[b]! * c;
          re[b] = re[a]! - x;
          im[b] = im[a]! - y;
          re[a] = re[a]! + x;
          im[a] = im[a]! + y;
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
        re[i] = re[i]! / size;
        im[i] = im[i]! / size;
      }
    },
  };
}
