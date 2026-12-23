import {
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  type IAutoMovieRandom,
} from "@automovie/interface";

import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";
import type { IProductionContactVoice } from "../contact-foley/IProductionContactVoice";
import { productionContactVoice } from "../contact-foley/productionContactVoice";
import { soundEventTone } from "../contact-foley/soundEventTone";
import { highFrequencyPole } from "../sound-propagation/highFrequencyPole";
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
  const start: number = propagation === undefined
    ? sampleAtFrame(event.frame)
    : Math.round(propagation.arrivalTimeSeconds * sampleRate);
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
  const spectralGain: number =
    1 - highFrequencyPole(propagation?.highFrequencyGain ?? 1, sampleRate);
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
    const modeStepRe: Float64Array = new Float64Array(modeCount);
    const modeStepIm: Float64Array = new Float64Array(modeCount);
    const modeRe: Float64Array = new Float64Array(modeCount);
    const modeIm: Float64Array = new Float64Array(modeCount);
    const twoPi: number = 2 * Math.PI;
    for (let m: number = 0; m < modeCount; ++m) {
      const mode = voice.modes[m]!;
      modeGains[m] = mode.gain;
      modeDecays[m] = mode.decaySeconds;
      modeHzs[m] = mode.hz;
      const decayStep: number = Math.exp(-1 / (sampleRate * mode.decaySeconds));
      const omega: number = (twoPi * mode.hz) / sampleRate;
      modeStepRe[m] = decayStep * Math.cos(omega);
      modeStepIm[m] = decayStep * Math.sin(omega);
    }
    const burstStep: number = Math.exp(-1 / (sampleRate * burstSeconds));
    let burstEnv: number = 1;
    // Periodically resync damped complex phasors every 1024 samples so binary64
    // recurrence error stays ~1e-13 (six orders of magnitude below Float32 ULP).
    for (let index: number = 0; index < count; ++index) {
      if ((index & 1023) === 0) {
        const t: number = index / sampleRate;
        burstEnv = Math.exp(-t / burstSeconds);
        for (let m: number = 0; m < modeCount; ++m) {
          const env: number = modeGains[m]! * Math.exp(-t / modeDecays[m]!);
          if (env === 0) {
            modeRe[m] = 0;
            modeIm[m] = 0;
          } else {
            const phase: number = twoPi * modeHzs[m]! * t;
            modeRe[m] = env * Math.cos(phase);
            modeIm[m] = env * Math.sin(phase);
          }
        }
      }
      let base: number =
        burstEnv > 0 ? seededNoise(stream, index) * noiseShare * burstEnv : 0;
      for (let m: number = 0; m < modeCount; ++m) {
        const re: number = modeRe[m]!;
        const im: number = modeIm[m]!;
        base += im;
        const sr: number = modeStepRe[m]!;
        const si: number = modeStepIm[m]!;
        modeRe[m] = re * sr - im * si;
        modeIm[m] = re * si + im * sr;
      }
      burstEnv *= burstStep;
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
  const decayStep: number = Math.exp(-5 / denom);
  let envelope: number = 1;
  for (let index: number = 0; index < count; ++index) {
    const t: number = index / sampleRate;
    const normalized: number = index / denom;
    if ((index & 1023) === 0) envelope = Math.exp(-5 * normalized);
    const noise: number = seededNoise(stream, index);
    const base: number =
      soundEventTone(event.kind, t, normalized, noise) * envelope;
    envelope *= decayStep;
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
