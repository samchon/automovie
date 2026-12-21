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
    // Stage 2 consumes stage 1's output directly, so each band keeps 4 scalars
    // [y0_1, y0_2, y1_1, y1_2] while all bands share input history (in1, in2).
    const state: Float64Array = new Float64Array(bandCount * 4);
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
    const BLOCK: number = 4096;
    const xs: Float64Array = new Float64Array(BLOCK);
    const ys: Float64Array = new Float64Array(BLOCK);
    let in1: number = 0;
    let in2: number = 0;

    function processBlock(blockStart: number, len: number, accumulate: boolean): void {
      const baseIndex: number = blockStart - sampleOrigin;
      for (let i: number = 0; i < len; ++i)
        xs[i] = 2 * noise.float(baseIndex + i) - 1;
      if (accumulate) ys.fill(0, 0, len);
      for (let k: number = 0; k < bandCount; ++k) {
        const b0: number = b0s[k]!;
        const a1: number = a1s[k]!;
        const a2: number = a2s[k]!;
        const gain: number = gains[k]!;
        const sOff: number = k * 4;
        let x1: number = in1;
        let x2: number = in2;
        let y01: number = state[sOff]!;
        let y02: number = state[sOff + 1]!;
        let y11: number = state[sOff + 2]!;
        let y12: number = state[sOff + 3]!;
        if (accumulate) {
          for (let i: number = 0; i < len; ++i) {
            const x: number = xs[i]!;
            const y0: number = b0 * x - b0 * x2 - a1 * y01 - a2 * y02;
            const y1: number = b0 * y0 - b0 * y02 - a1 * y11 - a2 * y12;
            x2 = x1;
            x1 = x;
            y02 = y01;
            y01 = y0;
            y12 = y11;
            y11 = y1;
            ys[i] = ys[i]! + gain * y1;
          }
        } else {
          for (let i: number = 0; i < len; ++i) {
            const x: number = xs[i]!;
            const y0: number = b0 * x - b0 * x2 - a1 * y01 - a2 * y02;
            const y1: number = b0 * y0 - b0 * y02 - a1 * y11 - a2 * y12;
            x2 = x1;
            x1 = x;
            y02 = y01;
            y01 = y0;
            y12 = y11;
            y11 = y1;
          }
        }
        state[sOff] = y01;
        state[sOff + 1] = y02;
        state[sOff + 2] = y11;
        state[sOff + 3] = y12;
      }
      if (len === 1) {
        in2 = in1;
        in1 = xs[0]!;
      } else if (len >= 2) {
        in2 = xs[len - 2]!;
        in1 = xs[len - 1]!;
      }
    }

    for (let at: number = sampleOrigin; at < first; at += BLOCK) {
      const len: number = Math.min(BLOCK, first - at);
      processBlock(at, len, false);
    }

    // Split steady interior samples from fade edges: inside the bed where
    // inside === 1 and outside === 0, sin(pi/2) === 1 and cos(0) === 1
    // identically in binary64, avoiding trig/clamp calls on every sample.
    const fadeInEnd: number = Math.min(last, fadeIn + crossfade);
    const fadeOutStart: number = Math.max(first, fadeOut);
    const halfPi: number = Math.PI / 2;
    const disjointFades: boolean = fadeInEnd <= fadeOutStart;
    for (let blockStart: number = first; blockStart < last; blockStart += BLOCK) {
      const len: number = Math.min(BLOCK, last - blockStart);
      processBlock(blockStart, len, true);
      const blockEnd: number = blockStart + len;
      if (disjointFades) {
        if (blockStart >= fadeInEnd && blockEnd <= fadeOutStart) {
          for (let i: number = 0; i < len; ++i) {
            const value: number = scale * ys[i]!;
            const out: number = (blockStart + i) * 2;
            pcm[out] = pcm[out]! + value;
            pcm[out + 1] = pcm[out + 1]! + value;
          }
        } else {
          for (let i: number = 0; i < len; ++i) {
            const at: number = blockStart + i;
            let value: number;
            if (at < fadeInEnd) {
              const inside: number = Math.min(
                1,
                Math.max(0, (at - fadeIn + 0.5) / crossfade),
              );
              value = scale * ys[i]! * Math.sin(halfPi * inside);
            } else if (at < fadeOutStart) {
              value = scale * ys[i]!;
            } else {
              const outside: number = Math.min(
                1,
                Math.max(0, (at - fadeOut + 0.5) / crossfade),
              );
              value = scale * ys[i]! * Math.cos(halfPi * outside);
            }
            const out: number = at * 2;
            pcm[out] = pcm[out]! + value;
            pcm[out + 1] = pcm[out + 1]! + value;
          }
        }
      } else {
        for (let i: number = 0; i < len; ++i) {
          const at: number = blockStart + i;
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
            ys[i]! *
            Math.sin(halfPi * inside) *
            Math.cos(halfPi * outside);
          const out: number = at * 2;
          pcm[out] = pcm[out]! + value;
          pcm[out + 1] = pcm[out + 1]! + value;
        }
      }
    }
  });
}
