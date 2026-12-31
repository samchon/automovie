import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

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
 * storage rounds each product. The limiter therefore aims `HEADROOM_DECIBELS`
 * under the ceiling and measures its output once. What is still over is taken
 * by one gain on the whole master.
 *
 * @param props The master, its rate, the ceiling and the limiter lengths.
 * @returns The smallest gain any pass applied to a frame in dB, and the
 *   accepted master peak over frames starting at sample zero.
 * @throws When a length is out of range or the master is not whole frames.
 */
export function limitTruePeak(
  props: ILimitTruePeakProps,
  work?: IAutoMovieWorkObserver,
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
  const aim: number = ceiling * powBinary64(10, -HEADROOM_DECIBELS / 20);
  const lookAhead: number = Math.round(
    props.lookAheadSeconds * props.sampleRate,
  );
  const release: number =
    1 -
      AutoMovieGeometryMath.exp(-1 / (props.releaseSeconds * props.sampleRate));
  const frames: number = pcm.length / channels;

  // One array holds each frame's peak, then its required gain.
  const required: Float32Array =
    props.scratch && props.scratch.required.length >= frames
      ? props.scratch.required.subarray(0, frames)
      : new Float32Array(frames);
  const level: number = props.mix?.gain ?? 1;
  let peaks: Float32Array = required;
  if (props.mix) peaks = props.mix.peaks.above(aim / level, work);
  else {
    const before: number = measureTruePeakFrames(pcm, required, aim, channels, work);
    if (before <= ceiling) return { gainDb: 0, peak: before };
  }
  work?.debit("operations", frames);
  work?.debit("traversed", 2 * required.byteLength);
  for (let frame: number = 0; frame < frames; ++frame)
    required[frame] = Math.min(1, aim / (peaks[frame]! * level));
  const heldLength: number = 1 + lookAhead;
  const held: Float32Array =
    props.scratch && props.scratch.held.length >= heldLength
      ? props.scratch.held.subarray(0, heldLength)
      : new Float32Array(heldLength);
  work?.debit("operations", frames + 2 * lookAhead);
  work?.debit("traversed", 2 * pcm.byteLength + required.byteLength);
  const deepest: number = applyTruePeakGain(
    pcm,
    required,
    held,
    lookAhead,
    release,
    channels,
    props.scratch?.deque,
  );
  const after: number = measureTruePeakFrames(pcm, required, aim, channels, work);
  if (after <= ceiling)
    return {
      gainDb: (20 * AutoMovieGeometryMath.log(deepest)) / Math.LN10,
      peak: after,
    };
  const rest: number = aim / after;
  work?.debit("operations", pcm.length);
  work?.debit("traversed", 2 * pcm.byteLength);
  for (let index: number = 0; index < pcm.length; ++index)
    pcm[index] = pcm[index]! * rest;
  return {
    gainDb: (20 * AutoMovieGeometryMath.log(deepest * rest)) / Math.LN10,
    peak: aim,
  };
}

/** The step that a peak meter shows, kept free under the ceiling. */
const HEADROOM_DECIBELS: number = 0.1;
