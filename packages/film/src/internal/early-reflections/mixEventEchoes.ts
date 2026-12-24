import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieProductionSoundEvent,
  IAutoMovieSoundPropagationProfile,
  IAutoMovieVector3,
} from "@automovie/interface";

import { absorbSound } from "../sound-propagation/absorbSound";
import { levelAtDistance } from "../sound-propagation/levelAtDistance";
import type { ISoundSampleClock } from "../sound-rendering/ISoundSampleClock";
import { accumulateMixSample } from "../sound-rendering/accumulateMixSample";
import { eventStartSample } from "../sound-rendering/eventStartSample";
import { renderEventSignal } from "../sound-rendering/renderEventSignal";
import { filterMinimumPhase } from "../sound-spectrum/filterMinimumPhase";
import type { ISoundStage } from "../spatial-sound/ISoundStage";
import type { IRoomEchoes } from "./IRoomEchoes";

const { inverse, rotateVector } = AutoMovieGeometryQuaternion;
const { length, scale, subtract } = AutoMovieGeometryVector3;
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Mix the first reflections of an event after its direct sound.
 *
 * Each arrives later by its longer way, at the level that the event's own law
 * gives that way, with the loss of each face and of the longer way through the
 * air. It comes from where its image stands. An event without the rotation of
 * its listener has its echoes from every side.
 *
 * @param pcm The interleaved mix.
 * @param sampleRate The plan's sample rate.
 * @param event The event whose echoes are mixed.
 * @param echoes Its echoes in the room.
 * @param law How a sound loses its level over its way.
 * @param sampleAtFrame The prepared conversion to the presentation clock.
 * @param stage The loudspeakers of the mix.
 * @param recording The adopted samples of a recording that the event declares.
 */
export function mixEventEchoes(
  pcm: Float32Array<ArrayBufferLike>,
  sampleRate: number,
  event: IAutoMovieProductionSoundEvent,
  echoes: IRoomEchoes,
  law: IAutoMovieSoundPropagationProfile["distanceGain"],
  sampleAtFrame: ISoundSampleClock["at"],
  stage: ISoundStage,
  recording?: Float32Array<ArrayBufferLike>,
): void {
  const { propagation, spreadRadiusMeters: spread, listenerRotation } = event;
  if (propagation?.boundary === "trimmed-at-segment") return;
  const start: number = eventStartSample(event, sampleRate, sampleAtFrame);
  const frames: number = Math.floor(pcm.length / stage.channels);
  const dry: Float64Array = renderEventSignal(
    event,
    sampleRate,
    Math.max(0, frames - start),
    recording,
  );
  if (dry.length === 0) return;
  // Every distance is that to the members of the source, as for the direct sound.
  const direct: number = Math.hypot(event.distanceMeters, spread);
  function level(metres: number): number {
    return levelAtDistance(law, metres, event.sound?.referenceMeters);
  }
  const own: number = ((propagation?.distanceGain ??
    event.attenuation) *
    event.densityGain) /
    level(direct);
  const filtered: Map<string, Float64Array> = new Map();
  const gains: Float64Array = new Float64Array(stage.channels);
  for (const { image, losses } of echoes.paths) {
    const way: IAutoMovieVector3 = subtract(image, event.listener);
    const metres: number = Math.hypot(length(way), spread);
    // What the air took on the direct way, it takes again for each such length.
    const ways: number = metres / Math.max(direct, 1e-6);
    const air: IAutoMovieProductionSoundEvent.IPropagation | undefined = propagation && {
      ...propagation,
      highFrequencyGain: propagation.highFrequencyGain === null ? null : powBinary64(propagation.highFrequencyGain, ways),
      ...(propagation.bandGains && {
        bandGains: propagation.bandGains.map(({ hz, gain }) => ({ hz, gain: powBinary64(gain, ways) })),
      }),
    };
    const clear: boolean = !air?.bandGains &&
      (air?.highFrequencyGain ??
      1) >= 1;
    const key: string = `${losses.map(({ id }): number => id).sort((a, b): number => a - b).join()}|${clear ? "" : ways}`;
    const heard: Float64Array = filtered.get(key) ?? filterMinimumPhase(
      clear ? dry : absorbSound(dry, air, sampleRate),
      (hz): number => losses.reduce((sum, { decibels }): number => sum + decibels(hz), 0), sampleRate);
    filtered.set(key, heard);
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
    const gain: number = own * level(metres);
    for (
      let index: number = 0;
      index < Math.min(heard.length, frames - first);
      ++index
    )
      for (let channel: number = 0; channel < gains.length; ++channel)
        accumulateMixSample(pcm, (first + index) * gains.length + channel, heard[index]! * gain * gains[channel]!);
  }
}
