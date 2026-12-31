import type {
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { absorbSound } from "../sound-propagation/absorbSound";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { STEREO_STAGE } from "../spatial-sound/STEREO_STAGE";
import type { ISoundSampleClock } from "./ISoundSampleClock";
import { eventStartSample } from "./eventStartSample";
import { renderEventSignal } from "./renderEventSignal";

/**
 * Mix the event's sound (`renderEventSignal`) from emission or declared arrival.
 *
 * A segment-trimmed event is skipped. Per-event pan, filter and density gains
 * feed the same Float32 accumulation order. The direction of the source gives one
 * gain for each loudspeaker.
 *
 * @param pcm The interleaved mix.
 * @param sampleRate The plan's sample rate.
 * @param event The event to mix.
 * @param sampleAtFrame The prepared conversion to the presentation clock.
 * @param stage The loudspeakers of the mix.
 * @param signal The sound of one source. Omitted: what the event sounds like
 *   without a recording.
 * @param absorb Optional prepared absorption reader for sharing FFT twiddles
 *   and band kernels within a render request, or pass-through for an already
 *   absorbed signal.
 */
export function mixEvent(
  pcm: Float32Array<ArrayBufferLike>,
  sampleRate: IAutoMovieProductionSoundPlan["sampleRate"],
  event: IAutoMovieProductionSoundEvent,
  sampleAtFrame: ISoundSampleClock["at"],
  stage: ISoundStage = STEREO_STAGE,
  signal?: Float64Array,
  absorb: (
    samples: Float64Array,
    propagation: IAutoMovieProductionSoundEvent.IPropagation | undefined,
    sampleRate: number,
  ) => Float64Array = absorbSound,
  work?: IAutoMovieWorkObserver,
): void {
  const propagation: IAutoMovieProductionSoundEvent.IPropagation | undefined = event.propagation;
  if (propagation?.boundary === "trimmed-at-segment") return;
  const start: number = eventStartSample(event, sampleRate, sampleAtFrame);
  const room: number = Math.max(
    0,
    Math.floor(pcm.length / stage.channels) - start,
  );
  const distGain: number = propagation?.distanceGain ?? event.attenuation;
  const densityGain: number = event.densityGain;
  // Skip source synthesis and absorption when an event adds exact zero to every PCM sample (#8315).
  if (room === 0 || distGain === 0 || densityGain === 0) return;
  const release: (() => void) | undefined = work?.reserve(stage.channels * Float64Array.BYTES_PER_ELEMENT);
  try {
    const gains: Float64Array = new Float64Array(stage.channels);
    stage.place(
      event.direction ?? { x: event.pan, y: 0, z: -Math.sqrt(Math.max(0, 1 - event.pan * event.pan)) },
      gains,
    );
    let hasAudibleChannel: boolean = false;
    for (let channel: number = 0; channel < gains.length; ++channel) {
      if (gains[channel] !== 0) {
        hasAudibleChannel = true;
        break;
      }
    }
    if (!hasAudibleChannel) return;
    const heard: Float64Array = absorb(
      signal ?? renderEventSignal(event, sampleRate, room),
      propagation,
      sampleRate,
    );
    const count: number = Math.min(heard.length, room);
    // Two source factors, then a gain and accumulation on each channel.
    work?.debit("operations", count * (2 + 2 * gains.length));
    work?.debit("traversed", count * (Float64Array.BYTES_PER_ELEMENT + gains.byteLength + 2 * gains.length * Float32Array.BYTES_PER_ELEMENT));
    for (let index: number = 0; index < count; ++index) {
      // Apply the declared equal-source density model before the master limiter,
      // preserving source-relative levels rather than clipping individual masses.
      const value: number = heard[index]! * distGain * densityGain;
      for (let channel: number = 0; channel < gains.length; ++channel)
        pcm[(start + index) * gains.length + channel]! += value * gains[channel]!;
    }
  } finally {
    release?.();
  }
}
