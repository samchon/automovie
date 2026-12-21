import {
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  type IAutoMovieRandom,
} from "@automovie/interface";

import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";
import type { IProductionContactVoice } from "../contact-foley/IProductionContactVoice";
import { productionContactVoice } from "../contact-foley/productionContactVoice";
import { soundEventTone } from "../contact-foley/soundEventTone";
import type { IMixEventPropagation } from "./IMixEventPropagation";
import type { ISoundSampleClock } from "./ISoundSampleClock";
import { accumulateMixSample } from "./accumulateMixSample";
import { noiseStream } from "./noiseStream";
import { seededNoise } from "./seededNoise";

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
  const durationSeconds: Record<
    Exclude<typeof event.kind, "contact">,
    number
  > = {
    arrival: 0.7,
    break: 0.48,
    reveal: 1.1,
    transition: 0.55,
  };
  const propagation: IMixEventPropagation | undefined = event.propagation;
  if (propagation?.boundary === "trimmed-at-segment") return;
  const start: number = sampleAtFrame(propagation?.arrivalFrame ?? event.frame);
  let voice: IProductionContactVoice | undefined;
  let seconds: number;
  if (event.kind === "contact") {
    voice = productionContactVoice(event.contact, sampleRate / 2);
    seconds = voice.seconds;
  } else seconds = durationSeconds[event.kind];
  const length: number = Math.round(seconds * sampleRate);
  const count: number = Math.min(length, Math.max(0, (pcm.length >>> 1) - start));
  const level: number = voice?.level ?? 1;
  const left: number = Math.sqrt((1 - event.pan) * 0.5);
  const right: number = Math.sqrt((1 + event.pan) * 0.5);
  const spectralGain: number = propagation?.highFrequencyGain ?? 1;
  const distGain: number = propagation?.distanceGain ?? event.attenuation;
  const densityGain: number = event.densityGain;
  let filtered: number = 0;
  const stream: IAutoMovieRandom = noiseStream(event.seed);
  if (voice !== undefined) {
    const burstSeconds: number = voice.burstSeconds;
    const noiseShare: number = CONTACT_MODES.noiseShare;
    const modeCount: number = voice.modes.length;
    const modeGains: Float64Array = new Float64Array(modeCount);
    const modeDecays: Float64Array = new Float64Array(modeCount);
    const modeHzs: Float64Array = new Float64Array(modeCount);
    for (let m: number = 0; m < modeCount; ++m) {
      const mode = voice.modes[m]!;
      modeGains[m] = mode.gain;
      modeDecays[m] = mode.decaySeconds;
      modeHzs[m] = mode.hz;
    }
    for (let index: number = 0; index < count; ++index) {
      const t: number = index / sampleRate;
      const noise: number = seededNoise(stream, index);
      let base: number = noise * noiseShare * Math.exp(-t / burstSeconds);
      for (let m: number = 0; m < modeCount; ++m)
        base +=
          modeGains[m]! *
          Math.exp(-t / modeDecays[m]!) *
          Math.sin(2 * Math.PI * modeHzs[m]! * t);
      const impulse: number = index === 0 ? 1 : 0;
      const dry: number = level * (base * 0.28 + impulse * 0.5);
      filtered += spectralGain * (dry - filtered);
      // Apply the declared equal-source density model before the master limiter,
      // preserving source-relative levels rather than clipping individual masses.
      const value: number = filtered * distGain * densityGain;
      const out: number = (start + index) * 2;
      accumulateMixSample(pcm, out, value * left);
      accumulateMixSample(pcm, out + 1, value * right);
    }
    return;
  }
  const denom: number = Math.max(1, length - 1);
  for (let index: number = 0; index < count; ++index) {
    const t: number = index / sampleRate;
    const noise: number = seededNoise(stream, index);
    const normalized: number = index / denom;
    const base: number =
      soundEventTone(event.kind, t, normalized, noise) *
      Math.exp(-5 * normalized);
    const impulse: number = index === 0 ? 1 : 0;
    const dry: number = level * (base * 0.28 + impulse * 0.5);
    filtered += spectralGain * (dry - filtered);
    // Apply the declared equal-source density model before the master limiter,
    // preserving source-relative levels rather than clipping individual masses.
    const value: number = filtered * distGain * densityGain;
    const out: number = (start + index) * 2;
    accumulateMixSample(pcm, out, value * left);
    accumulateMixSample(pcm, out + 1, value * right);
  }
}
