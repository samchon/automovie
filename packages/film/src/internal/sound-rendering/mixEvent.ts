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
import type { ISoundSampleClock } from "./ISoundSampleClock";
import { accumulateMixSample } from "./accumulateMixSample";
import { noiseStream } from "./noiseStream";
import { prepareContactSampler } from "./prepareContactSampler";
import { prepareToneSampler } from "./prepareToneSampler";

/**
 * Mix the event's procedural voice from emission or declared arrival.
 *
 * A segment-trimmed event is skipped. Per-event pan, filter and density gains
 * feed the same Float32 accumulation order. A contact plays its modal voice
 * (`productionContactVoice`) from its planned quantities: the modes carry their
 * own decay, the voice lasts until it has fallen by 60 dB, and the impact
 * speed scales the whole event, onset impulse included, since an impact's
 * radiated pressure is linear in its speed. Every other kind plays its fixed
 * tone under the shared envelope.
 *
 * @param pcm The interleaved stereo mix.
 * @param sampleRate The plan's sample rate.
 * @param event The event to mix.
 * @param sampleAtFrame The prepared conversion to the presentation clock.
 */
export function mixEvent(
  pcm: Float32Array<ArrayBufferLike>,
  sampleRate: IAutoMovieProductionSoundPlan["sampleRate"],
  event: IAutoMovieProductionSoundEvent,
  sampleAtFrame: ISoundSampleClock["at"],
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
  const room: number = Math.max(0, (pcm.length >>> 1) - start);
  const level: number = voice?.level ?? 1;
  // @todo An event carries its place between two loudspeakers only. Once the
  // plan declares a layout, the direction of the emitter gives one gain for
  // each loudspeaker, and the squares of the gains sum to one.
  const left: number = Math.sqrt((1 - event.pan) * 0.5);
  const right: number = Math.sqrt((1 + event.pan) * 0.5);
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
    const out: number = (start + index) * 2;
    accumulateMixSample(pcm, out, value * left);
    accumulateMixSample(pcm, out + 1, value * right);
  }
}
