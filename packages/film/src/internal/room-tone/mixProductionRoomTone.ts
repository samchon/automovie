import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionRoomTone,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { productionFrameBoundaryToGridTick } from "../production-clock/productionFrameBoundaryToGridTick";
import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { prepareSoundStage } from "../spatial-sound/prepareSoundStage";
import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import { createRoomToneLoop } from "./createRoomToneLoop";
import { prepareRoomToneSlope } from "./prepareRoomToneSlope";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Generate every room-tone bed of a plan and add it, equally from every
 * full-range loudspeaker, to an interleaved mix.
 *
 * A bed is seeded noise through one slope of first-order sections that carries
 * its tilt (`createRoomToneLoop`), scaled to `levelDbfs`. Its noise repeats when
 * the bed is longer than the loop.
 *
 * Two beds where one ends on the frame the other starts meet with an
 * equal-power crossfade (`sin` in, `cos` out) centred on the shared boundary
 * tick, so each extends half the crossfade past it. Any other edge fades with
 * the same curve inside the bed. The length is the longer `crossfadeSeconds` of
 * the beds at the edge, or `AUTOMOVIE_ROOM_TONE.crossfadeSeconds` when they
 * declare none. Frame boundaries map to sample ticks by the shared
 * nearest-tick rule.
 *
 * Every bed that has a part inside the film sounds there. A repeated id, an
 * interval that leaves the film or does not increase, beds that overlap, a
 * negative crossfade and a tilt too steep for the upper octaves are returned as
 * warnings that name the bed.
 *
 * @param pcm Interleaved mix, changed in place.
 * @param plan The plan whose `roomTone` beds are mixed.
 * @param stage The loudspeakers of the mix.
 */
export function mixProductionRoomTone(
  pcm: Float32Array,
  plan: IAutoMovieProductionSoundPlan,
  stage: ISoundStage = prepareSoundStage(plan.layout),
): IAutoMovieConstraintError[] {
  const { channels, everywhere }: ISoundStage = stage;
  const rate: number = plan.sampleRate;
  const frames: number = pcm.length / channels;
  const warnings: IAutoMovieConstraintError[] = [];
  function warn(
    index: number,
    path: string,
    value: unknown,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    warnings.push({
      ...productionSoundFinding(
        "range", `$input.plan.roomTone[${index}]${path}`, value, expected, reason, fix,
      ),
      severity: "warning",
    });
  }

  const declared: readonly IAutoMovieProductionRoomTone[] = plan.roomTone ?? [];
  const bandsHz: readonly number[] = AUTOMOVIE_ROOM_TONE.bandsHz.filter(
    (hz: number): boolean => hz < rate / 2,
  );
  declared.forEach((bed: IAutoMovieProductionRoomTone, index: number): void => {
    if (
      declared.some((
        other: IAutoMovieProductionRoomTone,
        at: number,
      ): boolean =>
        at < index &&
        (other.id === bed.id ||
          (other.startFrame < bed.endFrame && bed.startFrame < other.endFrame))) ||
      bed.startFrame < 0 ||
      bed.endFrame <= bed.startFrame ||
      bed.endFrame > plan.totalFrames ||
      (bed.crossfadeSeconds ?? 0) < 0
    )
      warn(
        index, "", bed.id,
        `A uniquely named interval inside the ${plan.totalFrames}-frame film that overlaps no other, with a nonnegative crossfade.`,
        `Room tone "${bed.id}" spans frames ${bed.startFrame} to ${bed.endFrame}${bed.crossfadeSeconds === undefined ? "" : ` with a crossfade of ${bed.crossfadeSeconds} s`}; it sounds in its part of the film, beside any bed that it overlaps.`,
        "Correct the interval, the id or the crossfade.",
      );
    // The slope of any audible bed loses its last octave near half the rate.
    const held: number = prepareRoomToneSlope(bed.tiltDbPerOctave, rate, bandsHz).length;
    if (held < bandsHz.length - 1)
      warn(
        index, ".tiltDbPerOctave", bed.tiltDbPerOctave,
        "A tilt that a slope can hold up to the octave below half the sample rate.",
        `Room tone "${bed.id}" asks for ${bed.tiltDbPerOctave} dB per octave, but the slope flattens above ${bandsHz[held - 1] ?? 0} Hz.`,
        "Give the bed a flatter tilt.",
      );
  });
  const beds: IAutoMovieProductionRoomTone[] = declared
    .map((bed: IAutoMovieProductionRoomTone): IAutoMovieProductionRoomTone => ({
      ...bed,
      startFrame: Math.max(0, bed.startFrame),
      endFrame: Math.min(plan.totalFrames, bed.endFrame),
    }))
    .filter(
      (bed: IAutoMovieProductionRoomTone): boolean =>
        bed.startFrame < bed.endFrame,
    );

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
    const seconds: number[] = [bed.crossfadeSeconds, met?.crossfadeSeconds].filter(
      (length: number | undefined): length is number =>
        length !== undefined && length >= 0,
    );
    return Math.max(
      1,
      Math.round(
        (seconds.length === 0
          ? AUTOMOVIE_ROOM_TONE.crossfadeSeconds
          : Math.max(...seconds)) * rate,
      ),
    );
  }

  for (const bed of beds) {
    const before: IAutoMovieProductionRoomTone | undefined = beds.find(
      (other: IAutoMovieProductionRoomTone): boolean =>
        other.endFrame === bed.startFrame,
    );
    const after: IAutoMovieProductionRoomTone | undefined = beds.find(
      (other: IAutoMovieProductionRoomTone): boolean =>
        other.startFrame === bed.endFrame,
    );
    const start: number = tick(bed.startFrame);
    const end: number = tick(bed.endFrame);
    const rise: number = fadeTicks(bed, before);
    const fall: number = fadeTicks(bed, after);
    const fadeIn: number = before ? start - Math.floor(rise / 2) : start;
    const fadeOut: number = after ? end - Math.floor(fall / 2) : end - fall;
    const first: number = Math.max(0, fadeIn);
    const last: number = Math.min(frames, after ? fadeOut + fall : end);
    if (last <= first) continue;
    const loop: Float64Array = createRoomToneLoop({
      tilt: bed.tiltDbPerOctave,
      seed: bed.seed,
      rate,
      length: last - first,
    });
    const level: number = powBinary64(10, bed.levelDbfs / 20);
    const loopLength: number = loop.length;
    const fadeInEnd: number = fadeIn + rise;
    const steadyStart: number = Math.min(last, Math.max(first, fadeInEnd));
    const steadyEnd: number = Math.max(steadyStart, Math.min(last, fadeOut));
    const halfPi: number = Math.PI / 2;
    let loopIndex: number = 0;

    // Fade-in (and any overlapping fade-out on very short beds).
    for (let at: number = first; at < steadyStart; ++at) {
      let value: number = level * loop[loopIndex]!;
      if (++loopIndex === loopLength) loopIndex = 0;
      if (at < fadeInEnd)
        value *= AutoMovieGeometryMath.sin(
          halfPi * ((at - fadeIn + 0.5) / rise),
        );
      if (at >= fadeOut)
        value *= AutoMovieGeometryMath.cos(
          halfPi * ((at - fadeOut + 0.5) / fall),
        );
      const base: number = at * channels;
      for (let channel: number = 0; channel < channels; ++channel)
        pcm[base +
          channel] =
          pcm[base +
          channel]! + value * everywhere[channel]!;
    }

    // Branchless steady-state interior (no trig or modulo per sample).
    if (channels === 2) {
      const w0: number = everywhere[0]!;
      const w1: number = everywhere[1]!;
      let out: number = steadyStart * 2;
      for (let at: number = steadyStart; at < steadyEnd; ++at) {
        const value: number = level * loop[loopIndex]!;
        if (++loopIndex === loopLength) loopIndex = 0;
        pcm[out] = pcm[out]! + value * w0;
        pcm[out + 1] = pcm[out + 1]! + value * w1;
        out += 2;
      }
    } else {
      let base: number = steadyStart * channels;
      for (let at: number = steadyStart; at < steadyEnd; ++at) {
        const value: number = level * loop[loopIndex]!;
        if (++loopIndex === loopLength) loopIndex = 0;
        for (let channel: number = 0; channel < channels; ++channel)
          pcm[base +
            channel] =
            pcm[base +
            channel]! + value * everywhere[channel]!;
        base += channels;
      }
    }

    // Fade-out tail.
    for (let at: number = steadyEnd; at < last; ++at) {
      let value: number = level * loop[loopIndex]!;
      if (++loopIndex === loopLength) loopIndex = 0;
      if (at < fadeInEnd)
        value *= AutoMovieGeometryMath.sin(
          halfPi * ((at - fadeIn + 0.5) / rise),
        );
      if (at >= fadeOut)
        value *= AutoMovieGeometryMath.cos(
          halfPi * ((at - fadeOut + 0.5) / fall),
        );
      const base: number = at * channels;
      for (let channel: number = 0; channel < channels; ++channel)
        pcm[base +
          channel] =
          pcm[base +
          channel]! + value * everywhere[channel]!;
    }
  }
  return warnings;
}
