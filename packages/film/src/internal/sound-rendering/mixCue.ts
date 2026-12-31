import type {
  IAutoMovieProductionSoundCue,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { STEREO_STAGE } from "../spatial-sound/STEREO_STAGE";
import { preparePlacedGains } from "../spatial-sound/preparePlacedGains";
import type { IRenderProductionSoundCueSampleRanges } from "./IRenderProductionSoundCueSampleRanges";
import type { ISoundSampleClock } from "./ISoundSampleClock";

/**
 * Mix one cue into its place, or into every full-range channel.
 *
 * The cue plays its source trim read at unit sample rate under the authored
 * fades. No rate reconciliation extends the trim.
 *
 * @param pcm The interleaved mix.
 * @param cue The cue to mix.
 * @param range The cue's presentation span and source trim in samples.
 * @param source The adopted mono asset, or the sound that stands in for it.
 * @param scoreEnvelope Per-sample gain on the presentation clock, or undefined
 *   for unity.
 * @param sampleAtFrame The prepared conversion to the presentation clock.
 * @param stage The loudspeakers of the mix.
 */
export function mixCue(
  pcm: Float32Array<ArrayBufferLike>,
  cue: IAutoMovieProductionSoundCue,
  range: IRenderProductionSoundCueSampleRanges,
  source: Float32Array<ArrayBufferLike>,
  scoreEnvelope: Float32Array | undefined,
  sampleAtFrame: ISoundSampleClock["at"],
  stage: ISoundStage = STEREO_STAGE,
  clipSamples?: {
    readonly start: number;
    readonly end: number;
    readonly startFrame?: number;
  },
  work?: IAutoMovieWorkObserver,
): void {
  if (cue.gain === 0) return;
  const start: number = range.presentation.start;
  const length: number = range.presentation.end - start;
  const fadeIn: number = sampleAtFrame(cue.fadeInFrames);
  const fadeOut: number = sampleAtFrame(cue.fadeOutFrames);
  const sourceStart: number = range.source.start;
  const count: number = Math.min(
    length,
    Math.min(range.source.end, source.length) - sourceStart,
  );
  const firstIndex: number =
    clipSamples === undefined
      ? 0
      : Math.max(0, clipSamples.start - start);
  const lastIndex: number =
    clipSamples === undefined
      ? count
      : Math.min(count, clipSamples.end - start);
  if (lastIndex <= firstIndex) return;
  const spreadMeters: number | undefined =
    cue.source?.type === "region" ? cue.source.spreadMeters : undefined;
  const initialFrame: number | undefined =
    clipSamples?.startFrame !== undefined && clipSamples.startFrame > cue.startFrame
      ? clipSamples.startFrame
      : undefined;
  let release: (() => void) | undefined;
  try {
    const gainsAt: ReturnType<typeof preparePlacedGains> =
      preparePlacedGains(
        stage,
        cue.place,
        cue.startFrame,
        sampleAtFrame,
        spreadMeters,
        initialFrame,
        work && ((bytes): void => {
          release = work.reserve(bytes);
        }),
      );
    const frames: number = lastIndex - firstIndex;
    work?.debit("operations", frames * stage.channels);
    work?.debit("traversed", frames * Float32Array.BYTES_PER_ELEMENT *
      ((scoreEnvelope ? 2 : 1) + 2 * stage.channels));
    for (let index: number = firstIndex; index < lastIndex; ++index) {
      const remain: number = length - index;
      const fade: number = (index < fadeIn ? index / fadeIn : 1) *
        (remain < fadeOut ? remain / fadeOut : 1);
      const position: number = start + index;
      const value: number = source[sourceStart + index]! * cue.gain * fade *
        (scoreEnvelope?.[position] ?? 1);
      const gains: ArrayLike<number> = gainsAt(index);
      for (let channel: number = 0; channel < stage.channels; ++channel)
        pcm[position * stage.channels + channel]! += value * gains[channel]!;
    }
  } finally {
    release?.();
  }
}
