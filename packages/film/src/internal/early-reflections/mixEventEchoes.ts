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
} from "@automovie/interface";

import { bandDecibels } from "../sound-propagation/bandDecibels";
import { highFrequencyPole } from "../sound-propagation/highFrequencyPole";
import { levelAtDistance } from "../sound-propagation/levelAtDistance";
import type { ISoundSampleClock } from "../sound-rendering/ISoundSampleClock";
import { eventStartSample } from "../sound-rendering/eventStartSample";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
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
): void {
  const { propagation, spreadRadiusMeters: spread, listenerRotation } = event;
  if (propagation?.boundary === "trimmed-at-segment") return;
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
  const own: number = ((propagation?.distanceGain ??
    event.attenuation) *
    event.densityGain) /
    level(direct);
  const air: (hz: number) => number = bandDecibels(
    propagation?.bandGains ??
      [{ hz: MIDDLE, gain: 1 }, { hz: HIGH, gain: propagation?.highFrequencyGain ?? 1 }],
  );
  const gains: Float64Array = new Float64Array(stage.channels);
  for (const { image, losses } of echoes.paths) {
    const way: IAutoMovieVector3 = subtract(image, event.listener);
    const metres: number = AutoMovieGeometryMath.hypot(length(way), spread);
    // What the air took on the direct way, it takes again for each such length.
    const ways: number = metres / Math.max(direct, 1e-6);
    function decibels(hz: number): number {
      return losses.reduce(
        (sum, loss): number => sum + loss.decibels(hz),
        ways * air(hz),
      );
    }
    const middle: number = decibels(MIDDLE);
    // A face that takes more of the middle than of the high tones leaves both at the middle's level.
    const pole: number = highFrequencyPole(
      powBinary64(10, Math.min(0, decibels(HIGH) - middle) / 20),
      sampleRate,
    );
    stage.place(
      listenerRotation
        ? scale(
            rotateVector(inverse(listenerRotation), way),
            1 / Math.max(metres, 1e-9),
          )
        : { x: 0, y: 0, z: 0 },
      gains,
    );
    const first: number = start +
      Math.round(((metres - direct) / echoes.speedOfSoundMetersPerSecond) * sampleRate);
    const gain: number = own *
      level(metres) *
      powBinary64(10, middle / 20) *
      (1 -
      pole);
    const end: number = Math.min(signal.length, frames - first);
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
}

/** Hertz at which an echo has its level. */
const MIDDLE: number = 1000;

/** Hertz at which its filter meets the loss, the band of `highFrequencyPole`. */
const HIGH: number = 8000;
