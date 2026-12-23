import {
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  type IAutoMovieRandom,
} from "@automovie/interface";

import { EVENT_TONES } from "../contact-foley/EVENT_TONES";
import type { IEventTone } from "../contact-foley/IEventTone";
import type { IProductionContactVoice } from "../contact-foley/IProductionContactVoice";
import { productionContactVoice } from "../contact-foley/productionContactVoice";
import { highFrequencyPole } from "../sound-propagation/highFrequencyPole";
import type { IMixEventPropagation } from "./IMixEventPropagation";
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
  const propagation: IMixEventPropagation | undefined = event.propagation;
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
  const count: number = Math.min(length, Math.max(0, (pcm.length >>> 1) - start));
  const level: number = voice?.level ?? 1;
  // @todo An event carries its place between two loudspeakers only. Once the
  // plan declares a layout, the direction of the emitter gives one gain for
  // each loudspeaker, and the squares of the gains sum to one.
  const left: number = Math.sqrt((1 - event.pan) * 0.5);
  const right: number = Math.sqrt((1 + event.pan) * 0.5);
  const spectralGain: number =
    1 - highFrequencyPole(propagation?.highFrequencyGain ?? 1, sampleRate);
  const distGain: number = propagation?.distanceGain ?? event.attenuation;
  const densityGain: number = event.densityGain;
  let filtered: number = 0;
  for (let index: number = 0; index < count; ++index) {
    // @todo The share of the voice and the click on the first sample stand in
    // for the pulse of the contact. Once an event carries the impulse and the
    // contact time of its two bodies, that pulse is mixed here.
    const dry: number = level * (sample(index) * 0.28 + (index === 0 ? 0.5 : 0));
    filtered += spectralGain * (dry - filtered);
    // Apply the declared equal-source density model before the master limiter,
    // preserving source-relative levels rather than clipping individual masses.
    const value: number = filtered * distGain * densityGain;
    const out: number = (start + index) * 2;
    accumulateMixSample(pcm, out, value * left);
    accumulateMixSample(pcm, out + 1, value * right);
  }
}
