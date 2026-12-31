import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSoundNodeFilter, IAutoMovieWorkObserver } from "@automovie/interface";

/**
 * Filter samples in place by one section of second order in direct form 1. The
 * coefficients follow the frequency, and are computed again only when it moves.
 * When frequency advances at a constant rate (as across a linear sweep segment),
 * `cos(omega)` and `sin(omega)` advance by unit-circle rotation with periodic
 * re-anchoring every {@link TRIG_REANCHOR_MASK} + 1 samples so phase error stays
 * near `1e-13` (far below 16-bit PCM quantization).
 *
 * @reference Robert Bristow-Johnson, "Audio EQ Cookbook", W3C Group Note: LPF,
 * HPF and BPF with constant 0 dB peak gain, https://www.w3.org/TR/audio-eq-cookbook/
 */
export function filterSound(
  samples: Float64Array,
  filter: Pick<IAutoMovieSoundNodeFilter, "pass" | "q">,
  hz: (index: number) => number,
  sampleRate: number,
  work?: IAutoMovieWorkObserver,
): Float64Array {
  const q: number = filter.q ?? Math.SQRT1_2;
  const twoQ: number = 2 * q;
  const omegaScale: number = (2 * Math.PI) / sampleRate;
  const maxHz: number = sampleRate * NYQUIST_SAFETY_RATIO;
  const pass: IAutoMovieSoundNodeFilter["pass"] = filter.pass;
  // Five products and four sums per output, plus each coefficient change.
  work?.debit("operations", 9 * samples.length);
  work?.debit("traversed", 2 * samples.byteLength);
  let corner: number = -1;
  let prevOmega: number = 0;
  let hasPrevOmega: boolean = false;
  let stepOmega: number = 0;
  let stepCos: number = 1;
  let stepSin: number = 0;
  let hasStep: boolean = false;
  let cosine: number = 1;
  let sine: number = 0;
  let sinceAnchor: number = 0;
  let [b0, b1, b2, a1, a2]: [number, number, number, number, number] = [
    0, 0, 0, 0, 0,
  ];
  let [x1, x2, y1, y2]: [number, number, number, number] = [0, 0, 0, 0];
  for (let index: number = 0; index < samples.length; ++index) {
    const frequency: number = Math.min(hz(index), maxHz);
    if (frequency !== corner) {
      work?.debit("operations");
      corner = frequency;
      const omega: number = omegaScale * frequency;
      const delta: number = hasPrevOmega ? omega - prevOmega : 0;
      if (
        hasPrevOmega &&
        sinceAnchor < TRIG_REANCHOR_INTERVAL &&
        hasStep &&
        Math.abs(delta - stepOmega) <= STEP_OMEGA_TOLERANCE
      ) {
        const nextCos: number = cosine * stepCos - sine * stepSin;
        const nextSin: number = sine * stepCos + cosine * stepSin;
        cosine = nextCos;
        sine = nextSin;
        ++sinceAnchor;
      } else {
        cosine = AutoMovieGeometryMath.cos(omega);
        sine = AutoMovieGeometryMath.sin(omega);
        sinceAnchor = 0;
        if (hasPrevOmega && delta !== 0) {
          if (!hasStep || Math.abs(delta - stepOmega) > STEP_OMEGA_TOLERANCE) {
            stepOmega = delta;
            stepCos = AutoMovieGeometryMath.cos(delta);
            stepSin = AutoMovieGeometryMath.sin(delta);
            hasStep = true;
          }
        } else {
          hasStep = false;
        }
      }
      prevOmega = omega;
      hasPrevOmega = true;
      const alpha: number = sine / twoQ;
      const invA0: number = 1 / (1 + alpha);
      const edge: number = pass === "low" ? 1 - cosine : 1 + cosine;
      b0 = (pass === "band" ? alpha : edge / 2) * invA0;
      b1 = (pass === "band" ? 0 : pass === "low" ? edge : -edge) * invA0;
      b2 = pass === "band" ? -b0 : b0;
      a1 = -2 * cosine * invA0;
      a2 = (1 - alpha) * invA0;
    } else {
      hasPrevOmega = false;
      hasStep = false;
    }
    const x0: number = samples[index]!;
    const y0: number = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
    samples[index] = y0;
  }
  return samples;
}

/**
 * Re-anchor interval in samples for the unit-circle rotation recurrence,
 * matching `prepareContactSampler` so cumulative phase drift stays near `1e-13`.
 */
const TRIG_REANCHOR_INTERVAL: number = 1024;

/**
 * Maximum deviation in `omega` step (radians/sample) treated as a constant-slope
 * segment; over 1024 samples `1e-12 * 1024 < 1.1e-9 rad`, far below 16-bit PCM.
 */
const STEP_OMEGA_TOLERANCE: number = 1e-12;

/**
 * Dimensionless Nyquist safety ceiling (`0.499` of `sampleRate`, strictly below
 * `0.5 * sampleRate`) keeping `omega < pi` and `sin(omega) > 0` so the
 * Bristow-Johnson biquad denominator `a0 = 1 + alpha` never degenerates across
 * all positive sample rates and `q > 0`.
 */
const NYQUIST_SAFETY_RATIO: number = 0.499;
