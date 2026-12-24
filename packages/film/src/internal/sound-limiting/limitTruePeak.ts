import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { ILimitTruePeakProps } from "./ILimitTruePeakProps";
import type { ILimitTruePeakResult } from "./ILimitTruePeakResult";
import { applyTruePeakGain } from "./applyTruePeakGain";
import { measureTruePeakFrames } from "./measureTruePeakFrames";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Hold the true peak of a master at or below a ceiling, in place.
 *
 * A deterministic look-ahead limiter rewrites the interleaved samples. Each
 * sample frame's peak is the largest absolute value over all channels of the
 * sample and the three 4× interpolants between it and the next (BS.1770-5
 * Annex 2, `TRUE_PEAK_PHASES`), and its required gain is the ceiling over that
 * peak, at most 1. The applied gain is the required gain held at its minimum
 * over the next `lookAheadSeconds`, released toward 1 with time constant
 * `releaseSeconds`, then averaged over the look-ahead. The average of held
 * values at every frame is at most that frame's required gain, so the attack
 * is a straight ramp that reaches each peak's gain by the peak.
 *
 * Interpolants read twelve samples on each side, so a gain that changes within
 * that window can leave an interpolant slightly over the ceiling, and Float32
 * storage rounds each product. The limiter therefore aims 2^−16 (0.00013 dB)
 * under the ceiling, re-measures its output, and limits again where a peak
 * remains over. When a pass does not halve what is over the ceiling, one gain on
 * the whole master takes the rest.
 *
 * @param props The master, its rate, the ceiling and the limiter lengths.
 * @returns The smallest gain any pass applied to a frame in dB, and the
 *   accepted master peak over frames starting at sample zero.
 * @throws When a length is out of range or the master is not whole frames.
 */
export function limitTruePeak(
  props: ILimitTruePeakProps,
): ILimitTruePeakResult {
  const { pcm, channels = 2 }: typeof props = props;
  if (
    props.lookAheadSeconds < 0 ||
    props.releaseSeconds <= 0 ||
    pcm.length % channels !== 0
  )
    throw new Error(
      `A true-peak limiter needs a ceiling, a nonnegative look-ahead, a positive release and whole ${channels === 2 ? "stereo" : `${channels}-channel`} frames, not ${props.ceilingDbtp} dBTP, ${props.lookAheadSeconds} s, ${props.releaseSeconds} s and ${pcm.length} samples.`,
    );
  const ceiling: number = powBinary64(10, props.ceilingDbtp / 20);
  const aim: number = ceiling * (1 - powBinary64(2, -16));
  const lookAhead: number = Math.round(
    props.lookAheadSeconds * props.sampleRate,
  );
  const release: number =
    1 - Math.exp(-1 / (props.releaseSeconds * props.sampleRate));
  const frames: number = pcm.length / channels;

  // One array is reused for every pass: first each frame's peak, then its
  // required gain.
  const required: Float32Array = new Float32Array(frames);
  const work: Float32Array = new Float32Array(frames + lookAhead);
  let deepest: number = 1;
  let over: number = Infinity;
  for (;;) {
    const peak: number = measureTruePeakFrames(pcm, required, aim, channels);
    if (peak <= ceiling) return { gainDb: 20 * Math.log10(deepest), peak };
    if (peak - ceiling > over / 2) {
      const gain: number = aim / peak;
      for (let index: number = 0; index < pcm.length; ++index)
        pcm[index] = pcm[index]! * gain;
      deepest = Math.min(deepest, gain);
    } else {
      for (let frame: number = 0; frame < frames; ++frame)
        required[frame] = Math.min(1, aim / required[frame]!);
      deepest = Math.min(
        deepest,
        applyTruePeakGain(pcm, required, work, lookAhead, release, channels),
      );
    }
    over = peak - ceiling;
  }
}
