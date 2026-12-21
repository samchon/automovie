import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";
import type {
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionRoomTone,
  IAutoMovieProductionSoundPlan,
  IAutoMovieRandom,
} from "@automovie/interface";

import { productionFrameBoundaryToGridTick } from "../production-clock/productionFrameBoundaryToGridTick";
import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";
import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneBand } from "./IRoomToneBand";
import type { IRoomTonePreparedBank } from "./IRoomTonePreparedBank";
import { prepareRoomToneBanks } from "./prepareRoomToneBanks";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const createRandom = AutoMovieGeometryRandom.createRandom;
const deriveSeed = AutoMovieGeometryRandom.deriveSeed;

/**
 * Generate every room-tone bed of a plan and add it, equally to both channels,
 * to an interleaved stereo mix.
 *
 * Source: the bed's seed keys a counter-based Philox stream
 * (`createRandom`, purpose `room-tone`), read at consecutive indices
 * as uniform noise in (−1, 1). Shape: a fixed bank of fourth-order band-pass
 * filters, each a second-order section run twice, at the base-two octave
 * centres from 31.25 Hz to 16 kHz (`AUTOMOVIE_ROOM_TONE.bandsHz`), each with
 * the one-octave bandwidth Q = 1/(2 sinh(ln 2 / 2)) ≈ 1.414 (Bristow-Johnson's
 * audio EQ cookbook band-pass, 0 dB peak). Band k's gain starts at `(tilt − 10
 * log10 2) × log2(f_k / 1 kHz)` dB, since white noise carries 3.01 dB more
 * energy per octave band each octave up, and is then fitted so the bank's
 * octave-band energies slope by the tilt. The bank's power gain for the noise's
 * variance of 1/3 is the mean of |H(e^jω)|² over a midpoint grid of 8192
 * frequencies, which fixes the scale that brings the bed's RMS to `levelDbfs`
 * without measuring the realization. Each distinct tilt's bank and power are
 * prepared once, and each bed runs them with its own filter history. The filters run
 * `AUTOMOVIE_ROOM_TONE.warmUpSeconds` of noise before the bed's first sample,
 * so the lowest band has settled when the bed is heard.
 *
 * Edges: two beds where one ends on the frame the other starts meet with an
 * equal-power crossfade (`sin` in, `cos` out) of
 * `AUTOMOVIE_ROOM_TONE.crossfadeSeconds` centred on the shared boundary tick,
 * so each extends half the crossfade past it. Any other edge fades with the
 * same curve inside the bed. Frame boundaries map to sample ticks by the shared
 * nearest-tick rule.
 *
 * It refuses, naming the bed, an interval outside the film or not increasing,
 * beds that overlap, a seed that is not a safe
 * integer and a repeated id.
 * Parameter pcm: Interleaved stereo mix, changed in place.
 * Parameter plan: The plan whose `roomTone` beds are mixed.
 */
export function mixProductionRoomTone(
  pcm: Float32Array,
  plan: IAutoMovieProductionSoundPlan,
): void {
  const beds: IAutoMovieProductionRoomTone[] = [...(plan.roomTone ?? [])].sort(
    (
      a: IAutoMovieProductionRoomTone,
      b: IAutoMovieProductionRoomTone,
    ): number => a.startFrame - b.startFrame,
  );
  const ids: Set<string> = new Set();
  beds.forEach((bed: IAutoMovieProductionRoomTone, index: number): void => {
    const previous: IAutoMovieProductionRoomTone | undefined = beds[index - 1];
    if (
      ids.has(bed.id) ||
      bed.startFrame < 0 ||
      bed.endFrame <= bed.startFrame ||
      bed.endFrame > plan.totalFrames ||
      (previous !== undefined && bed.startFrame < previous.endFrame)
    )
      throw new Error(
        `Room tone "${bed.id}" must be a uniquely named, nonoverlapping interval of whole frames inside the ${plan.totalFrames}-frame film with a level and tilt and a safe-integer seed, but spans frames ${bed.startFrame} to ${bed.endFrame} at ${bed.levelDbfs} dBFS, ${bed.tiltDbPerOctave} dB per octave and seed ${bed.seed}.`,
      );
    ids.add(bed.id);
  });

  const rate: number = plan.sampleRate;
  const frames: number = pcm.length / 2;
  const frameRate: IAutoMovieProductionFrameRate =
    resolveProductionFrameRate(plan);
  function tick(frame: number): number {
    return productionFrameBoundaryToGridTick({
      frame,
      frameRate,
      ticksPerSecond: rate,
      rounding: "nearest",
    });
  }
  const crossfade: number = Math.max(
    1,
    Math.round(AUTOMOVIE_ROOM_TONE.crossfadeSeconds * rate),
  );
  const half: number = Math.floor(crossfade / 2);
  const warmUp: number = Math.round(AUTOMOVIE_ROOM_TONE.warmUpSeconds * rate);
  const banks: ReadonlyMap<number, IRoomTonePreparedBank> =
    prepareRoomToneBanks(beds, rate);

  beds.forEach((bed: IAutoMovieProductionRoomTone, index: number): void => {
    const joinedBefore: boolean = beds[index - 1]?.endFrame === bed.startFrame;
    const joinedAfter: boolean = beds[index + 1]?.startFrame === bed.endFrame;
    const start: number = tick(bed.startFrame);
    const end: number = tick(bed.endFrame);
    const fadeIn: number = joinedBefore ? start - half : start;
    const fadeOut: number = joinedAfter ? end - half : end - crossfade;
    const first: number = Math.max(0, fadeIn);
    const last: number = Math.min(
      frames,
      joinedAfter ? fadeOut + crossfade : end,
    );

    const prepared: IRoomTonePreparedBank = banks.get(bed.tiltDbPerOctave)!;
    const bank: readonly IRoomToneBand[] = prepared.bands;
    const bandCount: number = bank.length;
    const state: Float64Array = new Float64Array(bandCount * 8);
    const gains: Float64Array = new Float64Array(bandCount);
    const b0s: Float64Array = new Float64Array(bandCount);
    const a1s: Float64Array = new Float64Array(bandCount);
    const a2s: Float64Array = new Float64Array(bandCount);
    for (let k: number = 0; k < bandCount; ++k) {
      const band: IRoomToneBand = bank[k]!;
      gains[k] = band.gain;
      b0s[k] = band.b0;
      a1s[k] = band.a1;
      a2s[k] = band.a2;
    }
    const scale: number =
      powBinary64(10, bed.levelDbfs / 20) / Math.sqrt(prepared.power / 3);
    const noise: IAutoMovieRandom = createRandom(
      deriveSeed(String(bed.seed), "room-tone"),
    );
    const sampleOrigin: number = first - warmUp;
    function nextSample(at: number): number {
      const x: number = 2 * noise.float(at - sampleOrigin) - 1;
      let y: number = 0;
      for (let k: number = 0; k < bandCount; ++k) {
        const b0: number = b0s[k]!;
        const a1: number = a1s[k]!;
        const a2: number = a2s[k]!;
        const offset: number = k * 8;
        const y0: number =
          b0 * x -
          b0 * state[offset + 1]! -
          a1 * state[offset + 2]! -
          a2 * state[offset + 3]!;
        state[offset + 1] = state[offset]!;
        state[offset] = x;
        state[offset + 3] = state[offset + 2]!;
        state[offset + 2] = y0;

        const o2: number = offset + 4;
        const y1: number =
          b0 * y0 -
          b0 * state[o2 + 1]! -
          a1 * state[o2 + 2]! -
          a2 * state[o2 + 3]!;
        state[o2 + 1] = state[o2]!;
        state[o2] = y0;
        state[o2 + 3] = state[o2 + 2]!;
        state[o2 + 2] = y1;
        y += gains[k]! * y1;
      }
      return y;
    }

    for (let at: number = sampleOrigin; at < first; ++at) nextSample(at);

    // Split steady interior samples from fade edges: inside the bed where
    // inside === 1 and outside === 0, sin(pi/2) === 1 and cos(0) === 1
    // identically in binary64, avoiding trig/clamp calls on every sample.
    const fadeInEnd: number = Math.min(last, fadeIn + crossfade);
    const fadeOutStart: number = Math.max(first, fadeOut);
    if (fadeInEnd <= fadeOutStart) {
      const halfPi: number = Math.PI / 2;
      for (let at: number = first; at < fadeInEnd; ++at) {
        const y: number = nextSample(at);
        const inside: number = Math.min(
          1,
          Math.max(0, (at - fadeIn + 0.5) / crossfade),
        );
        const value: number = scale * y * Math.sin(halfPi * inside);
        pcm[at * 2] = pcm[at * 2]! + value;
        pcm[at * 2 + 1] = pcm[at * 2 + 1]! + value;
      }
      for (let at: number = fadeInEnd; at < fadeOutStart; ++at) {
        const value: number = scale * nextSample(at);
        pcm[at * 2] = pcm[at * 2]! + value;
        pcm[at * 2 + 1] = pcm[at * 2 + 1]! + value;
      }
      for (let at: number = fadeOutStart; at < last; ++at) {
        const y: number = nextSample(at);
        const outside: number = Math.min(
          1,
          Math.max(0, (at - fadeOut + 0.5) / crossfade),
        );
        const value: number = scale * y * Math.cos(halfPi * outside);
        pcm[at * 2] = pcm[at * 2]! + value;
        pcm[at * 2 + 1] = pcm[at * 2 + 1]! + value;
      }
    } else {
      const halfPi: number = Math.PI / 2;
      for (let at: number = first; at < last; ++at) {
        const y: number = nextSample(at);
        // Equal-power fades over the crossfade length at each edge.
        const inside: number = Math.min(
          1,
          Math.max(0, (at - fadeIn + 0.5) / crossfade),
        );
        const outside: number = Math.min(
          1,
          Math.max(0, (at - fadeOut + 0.5) / crossfade),
        );
        const value: number =
          scale *
          y *
          Math.sin(halfPi * inside) *
          Math.cos(halfPi * outside);
        pcm[at * 2] = pcm[at * 2]! + value;
        pcm[at * 2 + 1] = pcm[at * 2 + 1]! + value;
      }
    }
  });
}
