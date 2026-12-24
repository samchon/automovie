import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionRoomTone,
  IAutoMovieProductionSoundPlan,
  IAutoMovieRandom,
} from "@automovie/interface";

import { productionFrameBoundaryToGridTick } from "../production-clock/productionFrameBoundaryToGridTick";
import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { prepareSoundStage } from "../spatial-sound/prepareSoundStage";
import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneBand } from "./IRoomToneBand";
import type { IRoomTonePreparedBank } from "./IRoomTonePreparedBank";
import type { IRoomToneSlope } from "./IRoomToneSlope";
import { ROOM_TONE_TOLERANCE_DECIBELS } from "./ROOM_TONE_TOLERANCE_DECIBELS";
import { prepareRoomToneBanks } from "./prepareRoomToneBanks";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const createRandom = AutoMovieGeometryRandom.createRandom;
const deriveSeed = AutoMovieGeometryRandom.deriveSeed;

/**
 * Generate every room-tone bed of a plan and add it, equally from every
 * full-range loudspeaker, to an interleaved mix.
 *
 * Source: the bed's seed keys a counter-based Philox stream
 * (`createRandom`, purpose `room-tone`), read at consecutive indices
 * as uniform noise in (−1, 1). Shape: a slope of first-order sections that
 * carries the tilt, then a bank of fourth-order band-pass filters, each a
 * second-order section run twice, at the base-two octave centres from 31.25 Hz
 * to 16 kHz (`AUTOMOVIE_ROOM_TONE.bandsHz`), each with the one-octave bandwidth
 * Q = 1/(2 sinh(ln 2 / 2)) ≈ 1.414 (Bristow-Johnson's audio EQ cookbook
 * band-pass, 0 dB peak). The gains of the bands are fitted until every octave
 * holds the energy of the tilt within `ROOM_TONE_TOLERANCE_DECIBELS`. The power
 * gain of the filters for the noise's variance of 1/3 fixes the scale that
 * brings the bed's RMS to `levelDbfs` without measuring the realization. Each
 * distinct tilt is prepared once, and each bed runs the filters with its own
 * history. The filters run until their start has died away before the bed's
 * first sample, so the lowest band has settled when the bed is heard.
 *
 * Edges: two beds where one ends on the frame the other starts meet with an
 * equal-power crossfade (`sin` in, `cos` out) centred on the shared boundary
 * tick, so each extends half the crossfade past it. Any other edge fades with
 * the same curve inside the bed. The length is the longer `crossfadeSeconds` of
 * the beds at the edge, or `AUTOMOVIE_ROOM_TONE.crossfadeSeconds` when they
 * declare none. Frame boundaries map to sample ticks by the shared
 * nearest-tick rule.
 *
 * It refuses, naming the bed, an interval outside the film or not increasing,
 * beds that overlap, a negative crossfade and a repeated id. A bed
 * whose tilt is steeper than the filters can hold is mixed with the closest
 * filters and returned as a warning with their error.
 * Parameter pcm: Interleaved mix, changed in place.
 * Parameter plan: The plan whose `roomTone` beds are mixed.
 */
export function mixProductionRoomTone(
  pcm: Float32Array,
  plan: IAutoMovieProductionSoundPlan,
  stage: ISoundStage = prepareSoundStage(plan.layout),
): IAutoMovieConstraintError[] {
  const { channels, everywhere }: ISoundStage = stage;
  function put(frame: number, value: number): void {
    for (let channel: number = 0; channel < channels; ++channel) {
      const out: number = frame * channels + channel;
      pcm[out] = pcm[out]! + value * everywhere[channel]!;
    }
  }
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
      (bed.crossfadeSeconds ?? 0) < 0 ||
      (previous !== undefined && bed.startFrame < previous.endFrame)
    )
      throw new Error(
        `Room tone "${bed.id}" must be a uniquely named, nonoverlapping interval inside the ${plan.totalFrames}-frame film with a nonnegative crossfade, but spans frames ${bed.startFrame} to ${bed.endFrame}${bed.crossfadeSeconds === undefined ? "" : ` with a crossfade of ${bed.crossfadeSeconds} s`}.`,
      );
    ids.add(bed.id);
  });

  const rate: number = plan.sampleRate;
  const frames: number = pcm.length / channels;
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
  /** The ticks of the fade where a bed begins or ends, and may meet another. */
  function fadeTicks(
    bed: IAutoMovieProductionRoomTone,
    met: IAutoMovieProductionRoomTone | undefined,
  ): number {
    const declared: number | undefined =
      met?.crossfadeSeconds === undefined
        ? bed.crossfadeSeconds
        : Math.max(met.crossfadeSeconds, bed.crossfadeSeconds ?? 0);
    return Math.max(
      1,
      Math.round((declared ?? AUTOMOVIE_ROOM_TONE.crossfadeSeconds) * rate),
    );
  }
  const banks: ReadonlyMap<number, IRoomTonePreparedBank> =
    prepareRoomToneBanks(beds, rate);
  const warnings: IAutoMovieConstraintError[] = [];
  for (const [index, bed] of (plan.roomTone ?? []).entries()) {
    const { error }: IRoomTonePreparedBank = banks.get(bed.tiltDbPerOctave)!;
    if (!(error <= ROOM_TONE_TOLERANCE_DECIBELS))
      warnings.push({
        ...productionSoundFinding(
          "range", `$input.plan.roomTone[${index}].tiltDbPerOctave`, bed.tiltDbPerOctave,
          `Octave energies within ${ROOM_TONE_TOLERANCE_DECIBELS} dB of the tilt.`,
          `Room tone "${bed.id}" asks for ${bed.tiltDbPerOctave} dB per octave, but the closest filters miss an octave by ${error.toFixed(2)} dB.`,
          "Give the bed a flatter tilt.",
        ),
        severity: "warning",
      });
  }

  beds.forEach((bed: IAutoMovieProductionRoomTone, index: number): void => {
    const joinedBefore: boolean = beds[index - 1]?.endFrame === bed.startFrame;
    const joinedAfter: boolean = beds[index + 1]?.startFrame === bed.endFrame;
    const start: number = tick(bed.startFrame);
    const end: number = tick(bed.endFrame);
    const rise: number = fadeTicks(bed, joinedBefore ? beds[index - 1] : undefined);
    const fall: number = fadeTicks(bed, joinedAfter ? beds[index + 1] : undefined);
    const fadeIn: number = joinedBefore ? start - Math.floor(rise / 2) : start;
    const fadeOut: number = joinedAfter ? end - Math.floor(fall / 2) : end - fall;
    const first: number = Math.max(0, fadeIn);
    const last: number = Math.min(
      frames,
      joinedAfter ? fadeOut + fall : end,
    );

    const prepared: IRoomTonePreparedBank = banks.get(bed.tiltDbPerOctave)!;
    const bank: readonly IRoomToneBand[] = prepared.bands;
    const slope: readonly IRoomToneSlope[] = prepared.slope;
    const bandCount: number = bank.length;
    // Each section of the slope keeps its last input and output. Stage 2 of a
    // band consumes stage 1's output directly, so each band keeps 4 scalars
    // [y0_1, y0_2, y1_1, y1_2] while all bands share input history (in1, in2).
    const slopeState: Float64Array = new Float64Array(slope.length * 2);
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
    const sampleOrigin: number = first - prepared.runIn;
    const BLOCK: number = 4096;
    const xs: Float64Array = new Float64Array(BLOCK);
    const ys: Float64Array = new Float64Array(BLOCK);
    let in1: number = 0;
    let in2: number = 0;

    function processBlock(blockStart: number, len: number): void {
      const baseIndex: number = blockStart - sampleOrigin;
      for (let i: number = 0; i < len; ++i)
        xs[i] = 2 * noise.float(baseIndex + i) - 1;
      slope.forEach(({ b0, b1, a1 }: IRoomToneSlope, k: number): void => {
        let x1: number = slopeState[2 * k]!;
        let y1: number = slopeState[2 * k + 1]!;
        for (let i: number = 0; i < len; ++i) {
          const x: number = xs[i]!;
          y1 = b0 * x + b1 * x1 - a1 * y1;
          x1 = x;
          xs[i] = y1;
        }
        slopeState[2 * k] = x1;
        slopeState[2 * k + 1] = y1;
      });
      ys.fill(0, 0, len);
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
      processBlock(at, len);
    }

    // Split steady interior samples from fade edges: inside the bed where
    // inside === 1 and outside === 0, sin(pi/2) === 1 and cos(0) === 1
    // identically in binary64, avoiding trig/clamp calls on every sample.
    const fadeInEnd: number = Math.min(last, fadeIn + rise);
    const fadeOutStart: number = Math.max(first, fadeOut);
    const halfPi: number = Math.PI / 2;
    const disjointFades: boolean = fadeInEnd <= fadeOutStart;
    for (let blockStart: number = first; blockStart < last; blockStart += BLOCK) {
      const len: number = Math.min(BLOCK, last - blockStart);
      processBlock(blockStart, len);
      const blockEnd: number = blockStart + len;
      if (disjointFades) {
        if (blockStart >= fadeInEnd && blockEnd <= fadeOutStart) {
          for (let i: number = 0; i < len; ++i) {
            put(blockStart + i, scale * ys[i]!);
          }
        } else {
          for (let i: number = 0; i < len; ++i) {
            const at: number = blockStart + i;
            let value: number;
            if (at < fadeInEnd) {
              const inside: number = Math.min(
                1,
                Math.max(0, (at - fadeIn + 0.5) / rise),
              );
              value = scale * ys[i]! * Math.sin(halfPi * inside);
            } else if (at < fadeOutStart) {
              value = scale * ys[i]!;
            } else {
              const outside: number = Math.min(
                1,
                Math.max(0, (at - fadeOut + 0.5) / fall),
              );
              value = scale * ys[i]! * Math.cos(halfPi * outside);
            }
            put(at, value);
          }
        }
      } else {
        for (let i: number = 0; i < len; ++i) {
          const at: number = blockStart + i;
          // Equal-power fades over the length at each edge.
          const inside: number = Math.min(
            1,
            Math.max(0, (at - fadeIn + 0.5) / rise),
          );
          const outside: number = Math.min(
            1,
            Math.max(0, (at - fadeOut + 0.5) / fall),
          );
          const value: number =
            scale *
            ys[i]! *
            Math.sin(halfPi * inside) *
            Math.cos(halfPi * outside);
          put(at, value);
        }
      }
    }
  });
  return warnings;
}
