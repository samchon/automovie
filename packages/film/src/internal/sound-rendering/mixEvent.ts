import {
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  type IAutoMovieRandom,
} from "@automovie/interface";

import { EVENT_TONES } from "../contact-foley/EVENT_TONES";
import type { IEventTone } from "../contact-foley/IEventTone";
import type { IProductionContactVoice } from "../contact-foley/IProductionContactVoice";
import { productionContactVoice } from "../contact-foley/productionContactVoice";
import { absorbSound } from "../sound-propagation/absorbSound";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { STEREO_STAGE } from "../spatial-sound/STEREO_STAGE";
import type { ISoundSampleClock } from "./ISoundSampleClock";
import { accumulateMixSample } from "./accumulateMixSample";
import { noiseStream } from "./noiseStream";
import { prepareContactSampler } from "./prepareContactSampler";
import { prepareToneSampler } from "./prepareToneSampler";

/**
 * Mix the event's procedural voice from emission or declared arrival.
 *
 * A segment-trimmed event is skipped. Per-event pan, filter and density gains
 * feed the same Float32 accumulation order. The direction of the source gives one
 * gain for each loudspeaker. A contact plays its modal voice
 * (`productionContactVoice`) from its planned quantities: the modes carry their
 * own decay, the voice lasts until it has fallen by 60 dB, and the impact
 * speed scales the whole event, onset impulse included, since an impact's
 * radiated pressure is linear in its speed. Every other kind plays its fixed
 * tone under the shared envelope.
 *
 * @param pcm The interleaved mix.
 * @param sampleRate The plan's sample rate.
 * @param event The event to mix.
 * @param sampleAtFrame The prepared conversion to the presentation clock.
 * @param stage The loudspeakers of the mix.
 */
export function mixEvent(
  pcm: Float32Array<ArrayBufferLike>,
  sampleRate: IAutoMovieProductionSoundPlan["sampleRate"],
  event: IAutoMovieProductionSoundEvent,
  sampleAtFrame: ISoundSampleClock["at"],
  stage: ISoundStage = STEREO_STAGE,
): void {
  const propagation: IAutoMovieProductionSoundEvent.IPropagation | undefined = event.propagation;
  if (propagation?.boundary === "trimmed-at-segment") return;
  const start: number = propagation === undefined
    ? sampleAtFrame(event.frame)
    : Math.round(propagation.arrivalTimeSeconds * sampleRate);
  const stream: IAutoMovieRandom = noiseStream(event.seed);
  const voice: IProductionContactVoice | null =
    event.kind === "contact" ? productionContactVoice(event.contact, sampleRate / 2) : null;
  const tone: IEventTone | null = event.kind === "contact" ? null : EVENT_TONES[event.kind];
  const length: number = Math.round((voice?.seconds ?? tone?.seconds ?? 0) * sampleRate);
  const sample: ((index: number) => number) | null = voice
    ? prepareContactSampler(voice, sampleRate, stream)
    : tone && prepareToneSampler(tone, length, sampleRate, stream);
  if (sample === null) return;
  const room: number = Math.max(0, Math.floor(pcm.length / stage.channels) - start);
  const level: number = voice?.level ?? 1;
  const gains: Float64Array = new Float64Array(stage.channels);
  stage.place(
    event.direction ?? { x: event.pan, y: 0, z: -Math.sqrt(Math.max(0, 1 - event.pan * event.pan)) },
    gains,
  );
  const distGain: number = propagation?.distanceGain ?? event.attenuation;
  const densityGain: number = event.densityGain;
  const dry: Float64Array = new Float64Array(Math.min(length, room));
  // @todo The share of the voice and the click on the first sample stand in
  // for the pulse of the contact. Once an event carries the impulse and the
  // contact time of its two bodies, that pulse is mixed here.
  for (let index: number = 0; index < dry.length; ++index)
    dry[index] = level * (sample(index) * 0.28 + (index === 0 ? 0.5 : 0));
  const heard: Float64Array = absorbSound(dry, propagation, sampleRate);
  for (let index: number = 0; index < Math.min(heard.length, room); ++index) {
    // Apply the declared equal-source density model before the master limiter,
    // preserving source-relative levels rather than clipping individual masses.
    const value: number = heard[index]! * distGain * densityGain;
    for (let channel: number = 0; channel < gains.length; ++channel)
      accumulateMixSample(pcm, (start + index) * gains.length + channel, value * gains[channel]!);
  }
}
