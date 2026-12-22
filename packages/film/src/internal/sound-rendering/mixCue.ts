import { AutoMovieGeometryMath } from "@automovie/geometry";
import {
  IAutoMovieProductionSoundCue,
  IAutoMovieProductionSoundPlan,
  type IAutoMovieRandom,
} from "@automovie/interface";

import type { IRenderProductionSoundCueSampleRanges } from "./IRenderProductionSoundCueSampleRanges";
import type { ISoundSampleClock } from "./ISoundSampleClock";
import { noiseStream } from "./noiseStream";
import { seededNoise } from "./seededNoise";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;
const TWO_PI: number = 2 * Math.PI;
/** Resync trigonometric phasors every 1024 samples to keep double-precision phase exact in Float32 PCM. */
const PHASOR_BLOCK: number = 1024;

function addStereoSample(
  pcm: Float32Array<ArrayBufferLike>,
  out: number,
  value: number,
): void {
  pcm[out] += value;
  const left: number = pcm[out]!;
  pcm[out + 1] += value;
  const right: number = pcm[out + 1]!;
  if (overflowsBinary64(left))
    throw new Error(
      `Production sound generated production mix overflows the Float32 range at index ${out}.`,
    );
  if (overflowsBinary64(right))
    throw new Error(
      `Production sound generated production mix overflows the Float32 range at index ${out + 1}.`,
    );
}

/**
 * Mix one cue into the stereo master.
 *
 * The cue plays its source trim read at unit sample rate under the authored
 * fades, or the bus stand-in when the asset is absent. No rate reconciliation
 * extends the trim.
 *
 * @param pcm The interleaved stereo mix.
 * @param sampleRate The plan's sample rate.
 * @param cue The cue to mix.
 * @param range The cue's presentation span and source trim in samples.
 * @param source The adopted mono asset, or undefined to play the stand-in.
 * @param scoreEnvelope Per-sample gain on the presentation clock, or undefined
 *   for unity.
 * @param sampleAtFrame The prepared conversion to the presentation clock.
 */
export function mixCue(
  pcm: Float32Array<ArrayBufferLike>,
  sampleRate: IAutoMovieProductionSoundPlan["sampleRate"],
  cue: IAutoMovieProductionSoundCue,
  range: IRenderProductionSoundCueSampleRanges,
  source: Float32Array<ArrayBufferLike> | undefined,
  scoreEnvelope: Float32Array | undefined,
  sampleAtFrame: ISoundSampleClock["at"],
): void {
  if (cue.gain === 0) return;
  const start: number = range.presentation.start;
  const length: number = range.presentation.end - start;
  if (length <= 0) return;
  const fadeIn: number = sampleAtFrame(cue.fadeInFrames);
  const fadeOut: number = sampleAtFrame(cue.fadeOutFrames);
  const cueGain: number = cue.gain;
  const sourceStart: number = range.source.start;
  const sourceEnd: number = range.source.end;

  if (source !== undefined) {
    const playedLimit: number = Math.min(sourceEnd, source.length);
    const activeLength: number = Math.min(
      length,
      Math.max(0, playedLimit - sourceStart),
    );
    if (activeLength <= 0) return;
    if (fadeIn === 0 && fadeOut === 0 && scoreEnvelope === undefined) {
      for (let index: number = 0; index < activeLength; ++index)
        addStereoSample(
          pcm,
          (start + index) * 2,
          source[sourceStart + index]! * cueGain,
        );
      return;
    }
    const envLen: number = scoreEnvelope?.length ?? 0;
    for (let index: number = 0; index < activeLength; ++index) {
      const fadeInGain: number =
        fadeIn === 0 ? 1 : index < fadeIn ? index / fadeIn : 1;
      const remain: number = length - index;
      const fadeOutGain: number =
        fadeOut === 0 ? 1 : remain < fadeOut ? remain / fadeOut : 1;
      const pos: number = start + index;
      const scoreGain: number =
        scoreEnvelope !== undefined && pos < envLen ? scoreEnvelope[pos]! : 1;
      addStereoSample(
        pcm,
        pos * 2,
        source[sourceStart + index]! *
          cueGain *
          (fadeInGain * fadeOutGain) *
          scoreGain,
      );
    }
    return;
  }

  const bus: IAutoMovieProductionSoundCue["bus"] = cue.bus;
  const envLen: number = scoreEnvelope?.length ?? 0;
  const hasFades: boolean = fadeIn !== 0 || fadeOut !== 0;

  if (bus === "effects") {
    const stream: IAutoMovieRandom = noiseStream(cue.seed);
    for (let index: number = 0; index < length; ++index) {
      const fade: number = hasFades
        ? (fadeIn === 0 ? 1 : index < fadeIn ? index / fadeIn : 1) *
          (fadeOut === 0
            ? 1
            : length - index < fadeOut
              ? (length - index) / fadeOut
              : 1)
        : 1;
      const pos: number = start + index;
      const scoreGain: number =
        scoreEnvelope !== undefined && pos < envLen ? scoreEnvelope[pos]! : 1;
      addStereoSample(
        pcm,
        pos * 2,
        seededNoise(stream, sourceStart + index) *
          0.16 *
          cueGain *
          fade *
          scoreGain,
      );
    }
    return;
  }

  if (bus === "music") {
    const w110: number = (TWO_PI * 110) / sampleRate;
    const w165: number = (TWO_PI * 165) / sampleRate;
    const cos110: number = Math.cos(w110);
    const sin110: number = Math.sin(w110);
    const cos165: number = Math.cos(w165);
    const sin165: number = Math.sin(w165);
    for (let block: number = 0; block < length; block += PHASOR_BLOCK) {
      const blockEnd: number = Math.min(length, block + PHASOR_BLOCK);
      const at0: number = sourceStart + block;
      let s1: number = Math.sin(w110 * at0);
      let c1: number = Math.cos(w110 * at0);
      let s2: number = Math.sin(w165 * at0);
      let c2: number = Math.cos(w165 * at0);
      for (let index: number = block; index < blockEnd; ++index) {
        const signal: number =
          s1 * 0.18 + s2 * 0.12 + 2 * s1 * c1 * 0.08;
        const fade: number = hasFades
          ? (fadeIn === 0 ? 1 : index < fadeIn ? index / fadeIn : 1) *
            (fadeOut === 0
              ? 1
              : length - index < fadeOut
                ? (length - index) / fadeOut
                : 1)
          : 1;
        const pos: number = start + index;
        const scoreGain: number =
          scoreEnvelope !== undefined && pos < envLen ? scoreEnvelope[pos]! : 1;
        addStereoSample(pcm, pos * 2, signal * cueGain * fade * scoreGain);
        const nextS1: number = s1 * cos110 + c1 * sin110;
        c1 = c1 * cos110 - s1 * sin110;
        s1 = nextS1;
        const nextS2: number = s2 * cos165 + c2 * sin165;
        c2 = c2 * cos165 - s2 * sin165;
        s2 = nextS2;
      }
    }
    return;
  }

  if (bus === "ambience") {
    const stream: IAutoMovieRandom = noiseStream(cue.seed);
    const w48: number = (TWO_PI * 48) / sampleRate;
    const cos48: number = Math.cos(w48);
    const sin48: number = Math.sin(w48);
    for (let block: number = 0; block < length; block += PHASOR_BLOCK) {
      const blockEnd: number = Math.min(length, block + PHASOR_BLOCK);
      const at0: number = sourceStart + block;
      let s: number = Math.sin(w48 * at0);
      let c: number = Math.cos(w48 * at0);
      for (let index: number = block; index < blockEnd; ++index) {
        const signal: number =
          seededNoise(stream, sourceStart + index) * 0.09 + s * 0.04;
        const fade: number = hasFades
          ? (fadeIn === 0 ? 1 : index < fadeIn ? index / fadeIn : 1) *
            (fadeOut === 0
              ? 1
              : length - index < fadeOut
                ? (length - index) / fadeOut
                : 1)
          : 1;
        const pos: number = start + index;
        const scoreGain: number =
          scoreEnvelope !== undefined && pos < envLen ? scoreEnvelope[pos]! : 1;
        addStereoSample(pcm, pos * 2, signal * cueGain * fade * scoreGain);
        const nextS: number = s * cos48 + c * sin48;
        c = c * cos48 - s * sin48;
        s = nextS;
      }
    }
    return;
  }

  const w175: number = (TWO_PI * 175) / sampleRate;
  const cos175: number = Math.cos(w175);
  const sin175: number = Math.sin(w175);
  for (let block: number = 0; block < length; block += PHASOR_BLOCK) {
    const blockEnd: number = Math.min(length, block + PHASOR_BLOCK);
    const at0: number = sourceStart + block;
    let s: number = Math.sin(w175 * at0);
    let c: number = Math.cos(w175 * at0);
    for (let index: number = block; index < blockEnd; ++index) {
      const fade: number = hasFades
        ? (fadeIn === 0 ? 1 : index < fadeIn ? index / fadeIn : 1) *
          (fadeOut === 0
            ? 1
            : length - index < fadeOut
              ? (length - index) / fadeOut
              : 1)
        : 1;
      const pos: number = start + index;
      const scoreGain: number =
        scoreEnvelope !== undefined && pos < envLen ? scoreEnvelope[pos]! : 1;
      addStereoSample(pcm, pos * 2, s * 0.08 * cueGain * fade * scoreGain);
      const nextS: number = s * cos175 + c * sin175;
      c = c * cos175 - s * sin175;
      s = nextS;
    }
  }
}
