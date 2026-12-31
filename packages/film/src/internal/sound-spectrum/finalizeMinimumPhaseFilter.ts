import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { IFourier } from "./IFourier";
import type { IMinimumPhaseFilter } from "./IMinimumPhaseFilter";
import type { IMinimumPhaseSpectrum } from "./IMinimumPhaseSpectrum";
import { MINIMUM_PHASE_RING } from "./MINIMUM_PHASE_RING";

/**
 * Exponentiate a scaled minimum-phase log spectrum, truncate its impulse
 * response to `MINIMUM_PHASE_RING` samples, and return its overlap-add filter
 * using two transforms.
 */
export function finalizeMinimumPhaseFilter(
  spectrum: IMinimumPhaseSpectrum,
  scale: number,
  fourier: IFourier,
  work?: IAutoMovieWorkObserver,
): IMinimumPhaseFilter {
  const { size }: IFourier = fourier;
  const half: number = size / 2;
  const { logMag, minPhase }: IMinimumPhaseSpectrum = spectrum;
  const filterRe: Float64Array = new Float64Array(size);
  const filterIm: Float64Array = new Float64Array(size);
  work?.debit("operations", half + 1);
  work?.debit("traversed", 8 * (half + 1) * Float64Array.BYTES_PER_ELEMENT);
  // The filter is real, so its upper half mirrors its lower one.
  for (let k: number = 0; k <= half; ++k) {
    const gain: number = AutoMovieGeometryMath.exp(logMag[k]! * scale);
    const phase: number = minPhase[k]! * scale;
    const mirror: number = (size - k) % size;
    filterRe[k] = gain * AutoMovieGeometryMath.cos(phase);
    filterIm[k] = gain * AutoMovieGeometryMath.sin(phase);
    filterRe[mirror] = filterRe[k]!;
    filterIm[mirror] = k === mirror ? filterIm[k]! : -filterIm[k]!;
  }
  // End its answer with the ring, or its last whisper would wrap into the start of a part.
  fourier.inverse(filterRe, filterIm, work);
  work?.debit("traversed", (size + Math.max(0, size - MINIMUM_PHASE_RING - 1)) * Float64Array.BYTES_PER_ELEMENT);
  filterRe.fill(0, MINIMUM_PHASE_RING + 1);
  filterIm.fill(0);
  fourier.forward(filterRe, filterIm, work);

  return {
    apply: (samples: Float64Array, trial?: IAutoMovieWorkObserver): Float64Array => {
      // Overlap-add. The filter is real, so two parts of the signal go through it as the
      // two parts of one complex signal.
      const answer: Float64Array = new Float64Array(
        samples.length + MINIMUM_PHASE_RING,
      );
      if (samples.length === 0) return answer;
      const release: (() => void) | undefined = trial?.reserve(2 * size * Float64Array.BYTES_PER_ELEMENT);
      try {
        const re: Float64Array = new Float64Array(size);
        const im: Float64Array = new Float64Array(size);
        for (
          let start: number = 0;
          start < samples.length;
          start += 2 * MINIMUM_PHASE_RING
        ) {
          trial?.debit("traversed", (2 * size + 2 * Math.min(samples.length - start, 2 * MINIMUM_PHASE_RING)) * Float64Array.BYTES_PER_ELEMENT);
          re.fill(0);
          im.fill(0);
          re.set(samples.subarray(start, start + MINIMUM_PHASE_RING));
          im.set(
            samples.subarray(
              start + MINIMUM_PHASE_RING,
              start + 2 * MINIMUM_PHASE_RING,
            ),
          );
          fourier.forward(re, im, trial);
          // Each complex product reads four components and writes two.
          trial?.debit("operations", 6 * size);
          trial?.debit("traversed", 6 * size * Float64Array.BYTES_PER_ELEMENT);
          for (let k: number = 0; k < size; ++k) {
            const a: number = filterRe[k]!;
            const b: number = filterIm[k]!;
            const x: number = re[k]!;
            const y: number = im[k]!;
            re[k] = x * a - y * b;
            im[k] = x * b + y * a;
          }
          fourier.inverse(re, im, trial);
          add(re, start);
          add(im, start + MINIMUM_PHASE_RING);
        }
        return answer;
      } finally {
        release?.();
      }

      /** Add the answer of one part from its first sample on. */
      function add(part: Float64Array, from: number): void {
        const count: number = Math.min(size, answer.length - from);
        trial?.debit("operations", count);
        trial?.debit("traversed", 3 * count * Float64Array.BYTES_PER_ELEMENT);
        for (let n: number = 0; n < count; ++n)
          answer[from + n] = answer[from + n]! + part[n]!;
      }
    },
  };
}
