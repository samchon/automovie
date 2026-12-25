import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { IKWeighting } from "./IKWeighting";

/**
 * Calculate the K-weighting filters of BS.1770-5, Annex 1, for a sample rate.
 *
 * The recommendation prints the coefficients at 48 kHz only. The frequency,
 * quality and gain of the analog filters behind that table are those of
 * libebur128, `ebur128/ebur128.c`, `ebur128_init_filter`, MIT. At 48 kHz they
 * give the table to 1e−15.
 *
 * @reference [libebur128](https://github.com/jiixyj/libebur128): the analog figures of
 * the two filters
 */
export function prepareKWeighting(sampleRate: number): IKWeighting {
  function stage(
    frequency: number,
    quality: number,
  ): { square: number; ratio: number; norm: number; a: [number, number] } {
    const k: number = Math.tan(Math.PI * frequency / sampleRate);
    const square: number = k * k;
    const ratio: number = k / quality;
    const norm: number = 1 + ratio + square;
    return {
      square,
      ratio,
      norm,
      a: [2 * (square - 1) / norm, (1 - ratio + square) / norm],
    };
  }
  const shelf = stage(1681.974450955533, 0.7071752369554196);
  const high: number = AutoMovieGeometryBinary64Operations.powBinary64(
    10,
    3.999843853973347 / 20,
  );
  const middle: number = AutoMovieGeometryBinary64Operations.powBinary64(
    high,
    0.4996667741545416,
  );
  return {
    shelfB: [
      (high + middle * shelf.ratio + shelf.square) / shelf.norm,
      2 * (shelf.square - high) / shelf.norm,
      (high - middle * shelf.ratio + shelf.square) / shelf.norm,
    ],
    shelfA: shelf.a,
    highPassA: stage(38.13547087602444, 0.5003270373238773).a,
  };
}
