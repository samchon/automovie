import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieProductionRoomTone,
  IAutoMovieProductionSoundPlan,
  IAutoMovieSoundPlace,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { prepareSoundSampleClock } from "../sound-rendering/prepareSoundSampleClock";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { preparePlacedGains } from "../spatial-sound/preparePlacedGains";
import { prepareSoundStage } from "../spatial-sound/prepareSoundStage";
import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneSlope } from "./IRoomToneSlope";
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
  places?: ReadonlyMap<string, IAutoMovieSoundPlace>,
  work?: IAutoMovieWorkObserver,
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
  const beds: {
    readonly bed: IAutoMovieProductionRoomTone;
    readonly startFrame: number;
    readonly endFrame: number;
    readonly slope: readonly IRoomToneSlope[];
  }[] = [];
  const seenIds: Set<string> = new Set();
  const slopes: Map<number, readonly IRoomToneSlope[]> = new Map();
  let minStart: number = Infinity;
  let maxEnd: number = -Infinity;
  for (let index: number = 0; index < declared.length; ++index) {
    const bed: IAutoMovieProductionRoomTone = declared[index]!;
    const id: string = bed.id;
    const duplicateId: boolean = seenIds.has(id);
    seenIds.add(id);
    const bedStart: number = bed.startFrame;
    const bedEnd: number = bed.endFrame;
    let overlaps: boolean = false;
    if (!duplicateId && bedStart < maxEnd && bedEnd > minStart) {
      for (let at: number = 0; at < index; ++at) {
        const other: IAutoMovieProductionRoomTone = declared[at]!;
        if (other.startFrame < bedEnd && bedStart < other.endFrame) {
          overlaps = true;
          break;
        }
      }
    }
    if (bedStart < minStart) minStart = bedStart;
    if (bedEnd > maxEnd) maxEnd = bedEnd;
    if (
      duplicateId ||
      overlaps ||
      bedStart < 0 ||
      bedEnd <= bedStart ||
      bedEnd > plan.totalFrames ||
      (bed.crossfadeSeconds ?? 0) < 0
    )
      warn(
        index, "", id,
        `A uniquely named interval inside the ${plan.totalFrames}-frame film that overlaps no other, with a nonnegative crossfade.`,
        `Room tone "${id}" spans frames ${bedStart} to ${bedEnd}${bed.crossfadeSeconds === undefined ? "" : ` with a crossfade of ${bed.crossfadeSeconds} s`}; it sounds in its part of the film, beside any bed that it overlaps.`,
        "Correct the interval, the id or the crossfade.",
      );
    // The slope of any audible bed loses its last octave near half the rate.
    const tilt: number = bed.tiltDbPerOctave;
    let slope: readonly IRoomToneSlope[] | undefined = slopes.get(tilt);
    if (slope === undefined) {
      slope = prepareRoomToneSlope(tilt, rate, bandsHz);
      slopes.set(tilt, slope);
    }
    const held: number = slope.length;
    if (held < bandsHz.length - 1)
      warn(
        index, ".tiltDbPerOctave", tilt,
        "A tilt that a slope can hold up to the octave below half the sample rate.",
        `Room tone "${id}" asks for ${tilt} dB per octave, but the slope flattens above ${bandsHz[held - 1] ?? 0} Hz.`,
        "Give the bed a flatter tilt.",
      );
    const startFrame: number = Math.max(0, bedStart);
    const endFrame: number = Math.min(plan.totalFrames, bedEnd);
    if (startFrame < endFrame) beds.push({ bed, startFrame, endFrame, slope });
  }

  const clock = prepareSoundSampleClock(plan);
  function tick(frame: number): number {
    return clock.at(frame);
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

  const firstByEnd: Map<number, IAutoMovieProductionRoomTone> = new Map();
  const firstByStart: Map<number, IAutoMovieProductionRoomTone> = new Map();
  for (const { bed, startFrame, endFrame } of beds) {
    if (!firstByEnd.has(endFrame)) firstByEnd.set(endFrame, bed);
    if (!firstByStart.has(startFrame)) firstByStart.set(startFrame, bed);
  }

  for (const { bed, startFrame, endFrame, slope } of beds) {
    const before: IAutoMovieProductionRoomTone | undefined = firstByEnd.get(startFrame);
    const after: IAutoMovieProductionRoomTone | undefined = firstByStart.get(endFrame);
    const start: number = tick(startFrame);
    const end: number = tick(endFrame);
    const rise: number = fadeTicks(bed, before);
    const fall: number = fadeTicks(bed, after);
    const fadeIn: number = before ? start - Math.floor(rise / 2) : start;
    const fadeOut: number = after ? end - Math.floor(fall / 2) : end - fall;
    const first: number = Math.max(0, fadeIn);
    const last: number = Math.min(frames, after ? fadeOut + fall : end);
    if (last <= first) continue;
    let release: (() => void) | undefined;
    let releaseGains: (() => void) | undefined;
    try {
      const loop: Float64Array = createRoomToneLoop({
        seed: bed.seed,
        rate,
        length: last - first,
        slope,
      }, work, work && ((bytes): void => {
        release = work.reserve(bytes);
      }));
      work?.debit("operations", (last - first) * channels);
      work?.debit("traversed", (last - first) * (
        Float64Array.BYTES_PER_ELEMENT + 2 * channels * Float32Array.BYTES_PER_ELEMENT
      ));
      const level: number = powBinary64(10, bed.levelDbfs / 20);
      const loopLength: number = loop.length;
      const bedPlace: IAutoMovieSoundPlace | undefined = places?.get(bed.id);
      const spreadMeters: number | undefined =
        bed.source?.type === "region" ? bed.source.spreadMeters : undefined;
      const placedGainsAt:
        | ReturnType<typeof preparePlacedGains>
        | undefined =
        bedPlace === undefined
          ? undefined
          : preparePlacedGains(
              stage,
              bedPlace,
              startFrame,
              tick,
              spreadMeters,
              undefined,
              work && ((bytes): void => {
                releaseGains = work.reserve(bytes);
              }),
            );
      const fadeInEnd: number = fadeIn + rise;
      const steadyStart: number = Math.min(last, Math.max(first, fadeInEnd));
      const steadyEnd: number = Math.max(steadyStart, Math.min(last, fadeOut));
      const halfPi: number = Math.PI / 2;
      const riseStep: number = halfPi / rise;
      const riseCosStep: number = AutoMovieGeometryMath.cos(riseStep);
      const riseSinStep: number = AutoMovieGeometryMath.sin(riseStep);
      const fallStep: number = halfPi / fall;
      const fallCosStep: number = AutoMovieGeometryMath.cos(fallStep);
      const fallSinStep: number = AutoMovieGeometryMath.sin(fallStep);
      let loopIndex: number = 0;

      // Fade-in (and any overlapping fade-out on very short beds).
      let inCos: number = 1;
      let inSin: number = 0;
      let outCos: number = 1;
      let outSin: number = 0;
      let outInitialized: boolean = false;
      for (let at: number = first; at < steadyStart; ++at) {
        let value: number = level * loop[loopIndex]!;
        if (++loopIndex === loopLength) loopIndex = 0;
        if (at < fadeInEnd) {
          const offset: number = at - first;
          if ((offset & 1023) === 0) {
            const angle: number = riseStep * (at - fadeIn + 0.5);
            inCos = AutoMovieGeometryMath.cos(angle);
            inSin = AutoMovieGeometryMath.sin(angle);
          }
          value *= inSin;
          const nextCos: number = inCos * riseCosStep - inSin * riseSinStep;
          const nextSin: number = inSin * riseCosStep + inCos * riseSinStep;
          inCos = nextCos;
          inSin = nextSin;
        }
        if (at >= fadeOut) {
          const outOffset: number = at - fadeOut;
          if (!outInitialized || (outOffset & 1023) === 0) {
            const angle: number = fallStep * (outOffset + 0.5);
            outCos = AutoMovieGeometryMath.cos(angle);
            outSin = AutoMovieGeometryMath.sin(angle);
            outInitialized = true;
          }
          value *= outCos;
          const nextCos: number = outCos * fallCosStep - outSin * fallSinStep;
          const nextSin: number = outSin * fallCosStep + outCos * fallSinStep;
          outCos = nextCos;
          outSin = nextSin;
        }
        const weights: ArrayLike<number> =
          placedGainsAt === undefined ? everywhere : placedGainsAt(Math.max(0, at - start));
        const base: number = at * channels;
        for (let channel: number = 0; channel < channels; ++channel)
          pcm[base +
            channel] =
            pcm[base +
            channel]! + value * weights[channel]!;
      }

      // Branchless steady-state interior (no trig or modulo per sample).
      if (placedGainsAt !== undefined) {
        let base: number = steadyStart * channels;
        for (let at: number = steadyStart; at < steadyEnd; ++at) {
          const value: number = level * loop[loopIndex]!;
          if (++loopIndex === loopLength) loopIndex = 0;
          const weights: ArrayLike<number> = placedGainsAt(Math.max(0, at - start));
          for (let channel: number = 0; channel < channels; ++channel)
            pcm[base + channel] = pcm[base + channel]! + value * weights[channel]!;
          base += channels;
        }
      } else if (channels === 2) {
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
      let tailOutCos: number = 1;
      let tailOutSin: number = 0;
      let tailOutInitialized: boolean = false;
      for (let at: number = steadyEnd; at < last; ++at) {
        let value: number = level * loop[loopIndex]!;
        if (++loopIndex === loopLength) loopIndex = 0;
        if (at < fadeInEnd)
          value *= AutoMovieGeometryMath.sin(
            halfPi * ((at - fadeIn + 0.5) / rise),
          );
        if (at >= fadeOut) {
          const outOffset: number = at - fadeOut;
          if (!tailOutInitialized || (outOffset & 1023) === 0) {
            const angle: number = fallStep * (outOffset + 0.5);
            tailOutCos = AutoMovieGeometryMath.cos(angle);
            tailOutSin = AutoMovieGeometryMath.sin(angle);
            tailOutInitialized = true;
          }
          value *= tailOutCos;
          const nextCos: number =
            tailOutCos * fallCosStep - tailOutSin * fallSinStep;
          const nextSin: number =
            tailOutSin * fallCosStep + tailOutCos * fallSinStep;
          tailOutCos = nextCos;
          tailOutSin = nextSin;
        }
        const weights: ArrayLike<number> =
          placedGainsAt === undefined ? everywhere : placedGainsAt(Math.max(0, at - start));
        const base: number = at * channels;
        for (let channel: number = 0; channel < channels; ++channel)
          pcm[base +
            channel] =
            pcm[base +
            channel]! + value * weights[channel]!;
      }
    } finally {
      releaseGains?.();
      release?.();
    }
  }
  return warnings;
}
