import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Build half-size radix-2 FFT twiddle tables (`cos(2*pi*k/size)`,
 * `-sin(2*pi*k/size)`) using exact cardinal/diagonal values and an eighth-wave
 * rotation recurrence re-anchored every 1024 steps (`O(size / 8192)` trig calls).
 */
export function buildFourierTwiddles(
  size: number,
  trig: {
    readonly cos: (radians: number) => number;
    readonly sin: (radians: number) => number;
  } = AutoMovieGeometryMath,
): {
  readonly cosine: Float64Array;
  readonly sine: Float64Array;
} {
  const halfSize: number = size >> 1;
  const cosine: Float64Array = new Float64Array(halfSize);
  const sine: Float64Array = new Float64Array(halfSize);
  cosine[0] = 1;
  sine[0] = -0;
  if (size >= 4) {
    const quarter: number = size >> 2;
    cosine[quarter] = 0;
    sine[quarter] = -1;
    if (size >= 8) {
      const eighth: number = size >> 3;
      cosine[eighth] = Math.SQRT1_2;
      sine[eighth] = -Math.SQRT1_2;
      cosine[quarter + eighth] = -Math.SQRT1_2;
      sine[quarter + eighth] = -Math.SQRT1_2;
      if (eighth > 1) {
        const step: number = (2 * Math.PI) / size;
        const stepCos: number = trig.cos(step);
        const stepSin: number = trig.sin(step);
        let c: number = 1;
        let s: number = 0;
        for (let k: number = 1; k < eighth; ++k) {
          if ((k & 1023) === 0) {
            const angle: number = step * k;
            c = trig.cos(angle);
            s = trig.sin(angle);
          } else {
            const nextC: number = c * stepCos - s * stepSin;
            const nextS: number = s * stepCos + c * stepSin;
            c = nextC;
            s = nextS;
          }
          cosine[k] = c;
          sine[k] = -s;
          cosine[quarter - k] = s;
          sine[quarter - k] = -c;
          cosine[quarter + k] = -s;
          sine[quarter + k] = -c;
          cosine[halfSize - k] = -c;
          sine[halfSize - k] = -s;
        }
      }
    }
  }
  return { cosine, sine };
}
