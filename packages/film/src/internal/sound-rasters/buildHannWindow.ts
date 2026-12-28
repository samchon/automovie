import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Evaluate the symmetric Hann window `0.5 - 0.5 * cos(2 * pi * pos / period)`
 * over `pos in [firstOffset, firstOffset + windowLength)`, with exact zero
 * endpoints at `pos = 0` and `pos = period`.
 *
 * Uses 0 trig calls for empty windows or exact endpoints, 1 trig call for a
 * single interior tap, 2 trig calls when starting at `firstOffset = 0`, and
 * 4 trig calls for a clipped multi-tap window.
 */
export function buildHannWindow(
  firstOffset: number,
  windowLength: number,
  period: number,
  trig: {
    readonly cos: (radians: number) => number;
    readonly sin: (radians: number) => number;
  } = AutoMovieGeometryMath,
): Float64Array {
  const window: Float64Array = new Float64Array(windowLength);
  if (windowLength === 1) {
    const pos: number = firstOffset;
    window[0] =
      pos === 0 || pos === period
        ? 0
        : 0.5 - 0.5 * trig.cos((2 * Math.PI * pos) / period);
    return window;
  }
  if (windowLength > 1) {
    const step: number = (2 * Math.PI) / period;
    const stepCos: number = trig.cos(step);
    const stepSin: number = trig.sin(step);
    let c: number = firstOffset === 0 ? 1 : trig.cos(firstOffset * step);
    let s: number = firstOffset === 0 ? 0 : trig.sin(firstOffset * step);
    for (let tap: number = 0; tap < windowLength; ++tap) {
      const pos: number = firstOffset + tap;
      window[tap] = pos === 0 || pos === period ? 0 : 0.5 - 0.5 * c;
      const nextC: number = c * stepCos - s * stepSin;
      const nextS: number = s * stepCos + c * stepSin;
      c = nextC;
      s = nextS;
    }
  }
  return window;
}
