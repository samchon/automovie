import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieProductionSoundEvent,
  IAutoMovieSoundPropagationProfile,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { bandDecibels } from "../sound-propagation/bandDecibels";
import { highFrequencyPole } from "../sound-propagation/highFrequencyPole";
import { levelAtDistance } from "../sound-propagation/levelAtDistance";
import type { ISoundSampleClock } from "../sound-rendering/ISoundSampleClock";
import { eventStartSample } from "../sound-rendering/eventStartSample";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import { ECHO_OMISSION_PEAK_BOUND } from "./ECHO_OMISSION_PEAK_BOUND";
import type { IRoomEchoes } from "./IRoomEchoes";

const { inverse, rotateVector } = AutoMovieGeometryQuaternion;
const { length, scale, subtract } = AutoMovieGeometryVector3;
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Mix the first reflections of an event after its direct sound.
 *
 * Each arrives later by its longer way, at the level that the event's own law
 * gives that way, from where its image stands. What the faces and the longer way
 * through the air take is one level at 1 kHz and one filter of one pole that
 * meets the loss at 8 kHz. An event without the rotation of its listener has its
 * echoes from every side.
 *
 * Paths whose summed certified peak contribution stays strictly below
 * {@link ECHO_OMISSION_PEAK_BOUND} (half a 16-bit PCM quantization step, and the
 * same share of the direct peak) are left out and reported; every kept path is
 * mixed unchanged in its declared order.
 *
 * @param pcm The interleaved mix.
 * @param sampleRate The plan's sample rate.
 * @param event The event whose echoes are mixed.
 * @param echoes Its echoes in the room.
 * @param law How a sound loses its level over its way.
 * @param sampleAtFrame The prepared conversion to the presentation clock.
 * @param stage The loudspeakers of the mix.
 * @param signal The sound of one source, as `renderEventSignal` gives it.
 */
export function mixEventEchoes(
  pcm: Float32Array<ArrayBufferLike>,
  sampleRate: number,
  event: IAutoMovieProductionSoundEvent,
  echoes: IRoomEchoes,
  law: IAutoMovieSoundPropagationProfile["distanceGain"],
  sampleAtFrame: ISoundSampleClock["at"],
  stage: ISoundStage,
  signal: Float64Array,
  work?: IAutoMovieWorkObserver,
): IRoomEchoes.IOmission {
  const { propagation, spreadRadiusMeters: spread, listenerRotation } = event;
  if (propagation?.boundary === "trimmed-at-segment")
    return { omittedPaths: 0, omittedPeakBound: 0 };
  work?.debit("operations", signal.length);
  work?.debit("traversed", signal.byteLength);
  let signalPeak: number = 0;
  for (let i: number = 0; i < signal.length; ++i) {
    const magnitude: number = Math.abs(signal[i]!);
    if (magnitude > signalPeak) signalPeak = magnitude;
  }
  if (signalPeak === 0)
    return { omittedPaths: echoes.paths.length, omittedPeakBound: 0 };

  const start: number = eventStartSample(event, sampleRate, sampleAtFrame);
  const frames: number = Math.floor(pcm.length / stage.channels);
  // Every distance is that to the members of the source, as for the direct sound.
  const direct: number = AutoMovieGeometryMath.hypot(
    event.distanceMeters,
    spread,
  );
  function level(metres: number): number {
    return levelAtDistance(law, metres, event.sound?.referenceMeters);
  }
  const directGain: number = (propagation?.distanceGain ?? event.attenuation) *
    event.densityGain;
  const own: number = directGain / level(direct);
  const directPeak: number = signalPeak * Math.abs(directGain);
  const omissionLimit: number = Math.min(
    ECHO_OMISSION_PEAK_BOUND,
    directPeak * ECHO_OMISSION_PEAK_BOUND,
  );
  const air: (hz: number) => number = bandDecibels(
    propagation?.bandGains ??
      [{ hz: MIDDLE, gain: 1 }, { hz: HIGH, gain: propagation?.highFrequencyGain ?? 1 }],
  );
  const inverseListenerRotation = listenerRotation
    ? inverse(listenerRotation)
    : null;

  interface ICandidate {
    readonly index: number;
    readonly way: IAutoMovieVector3;
    readonly metres: number;
    readonly ways: number;
    readonly middle: number;
    readonly linearGain: number;
    readonly first: number;
    readonly end: number;
    readonly bound: number;
  }

  const candidates: ICandidate[] = [];
  for (let index: number = 0; index < echoes.paths.length; ++index) {
    work?.debit("dependencies");
    const { image, losses }: IRoomEchoes.IPath = echoes.paths[index]!;
    const way: IAutoMovieVector3 = subtract(image, event.listener);
    const metres: number = AutoMovieGeometryMath.hypot(length(way), spread);
    const first: number = start +
      Math.round(((metres - direct) / echoes.speedOfSoundMetersPerSecond) * sampleRate);
    const end: number = Math.min(signal.length, frames - first);
    if (end <= 0) {
      candidates.push({
        index,
        way,
        metres,
        ways: 0,
        middle: 0,
        linearGain: 0,
        first,
        end,
        bound: 0,
      });
      continue;
    }
    // What the air took on the direct way, it takes again for each such length.
    const ways: number = metres / Math.max(direct, 1e-6);
    let middle: number = ways * air(MIDDLE);
    for (let l: number = 0; l < losses.length; ++l)
      middle += losses[l]!.decibels(MIDDLE);
    const linearGain: number = own * level(metres) * powBinary64(10, middle / 20);
    // The 1-pole low-pass filter has unit L1 norm and stage panning gains lie in [0, 1],
    // so signalPeak * |linearGain| certifies every sample on every channel.
    const bound: number = signalPeak * Math.abs(linearGain);
    candidates.push({
      index,
      way,
      metres,
      ways,
      middle,
      linearGain,
      first,
      end,
      bound,
    });
  }

  // Omit the quietest paths while their summed certified peak bound stays strictly under the limit.
  const order: number[] = candidates
    .map((_, i): number => i)
    .sort((a, b): number => candidates[a]!.bound - candidates[b]!.bound || a - b);
  const release: (() => void) | undefined = work?.reserve(candidates.length + stage.channels * Float64Array.BYTES_PER_ELEMENT);
  try {
    const omitted: Uint8Array = new Uint8Array(candidates.length);
    let omittedPaths: number = 0;
    let omittedPeakBound: number = 0;
    for (const i of order) {
      const bound: number = candidates[i]!.bound;
      if (candidates[i]!.end <= 0) {
        omitted[i] = 1;
        ++omittedPaths;
        continue;
      }
      if (omittedPeakBound + bound < omissionLimit) {
        omitted[i] = 1;
        omittedPeakBound += bound;
        ++omittedPaths;
      } else break;
    }

    const gains: Float64Array = new Float64Array(stage.channels);
    for (let i: number = 0; i < candidates.length; ++i) {
      if (omitted[i] === 1) continue;
      const { way, metres, ways, middle, linearGain, first, end }: ICandidate =
        candidates[i]!;
      const { losses }: IRoomEchoes.IPath = echoes.paths[i]!;
      let high: number = ways * air(HIGH);
      for (let l: number = 0; l < losses.length; ++l)
        high += losses[l]!.decibels(HIGH);
      // A face that takes more of the middle than of the high tones leaves both at the middle's level.
      const pole: number = highFrequencyPole(
        powBinary64(10, Math.min(0, high - middle) / 20),
        sampleRate,
      );
      stage.place(
        inverseListenerRotation
          ? scale(
              rotateVector(inverseListenerRotation, way),
              1 / Math.max(metres, 1e-9),
            )
          : { x: 0, y: 0, z: 0 },
        gains,
      );
      const gain: number = linearGain * (1 - pole);
      work?.debit("operations", end * (3 + 2 * gains.length));
      work?.debit("traversed", end * (Float64Array.BYTES_PER_ELEMENT + gains.byteLength + 2 * gains.length * Float32Array.BYTES_PER_ELEMENT));
      let heard: number = 0;
      for (let index: number = 0; index < end; ++index) {
        heard = signal[index]! * gain + heard * pole;
        for (let channel: number = 0; channel < gains.length; ++channel)
          pcm[(first +
            index) * gains.length +
            channel]! +=
            heard * gains[channel]!;
      }
    }
    return { omittedPaths, omittedPeakBound };
  } finally {
    release?.();
  }
}

/** Hertz at which an echo has its level. */
const MIDDLE: number = 1000;

/** Hertz at which its filter meets the loss, the band of `highFrequencyPole`. */
const HIGH: number = 8000;
