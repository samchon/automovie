import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type {
  IAutoMovieSoundAbsorption,
  IAutoMovieSoundRoom,
} from "@automovie/interface";

import { bandDecibels } from "../sound-propagation/bandDecibels";
import type { IRoomEchoes } from "./IRoomEchoes";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Prepare what a reflection at each surface of a room leaves of a sound.
 *
 * A surface that keeps the share `a` of the energy leaves `sqrt(1 - a)` of the
 * amplitude. The share of a surface that nobody knows is the average one of the
 * room: a sound meets a face once in each mean free time `4 V / (S c)` and is
 * 60 dB down after the reverberation time.
 *
 * @reference Kuttruff, "Room Acoustics", chapter 5, the mean free path and
 *   Eyring's equation.
 * @returns The loss of a surface, or null where nothing comes back from it.
 */
export function prepareReflectionLoss(
  room: IAutoMovieSoundRoom,
): (absorption: IAutoMovieSoundAbsorption | null) => IRoomEchoes.ILoss | null {
  const { volumeCubicMeters, surfaceSquareMeters, speedOfSoundMetersPerSecond = 343 } = room.size;
  const free: number = (4 *
    volumeCubicMeters) /
    (surfaceSquareMeters *
    speedOfSoundMetersPerSecond);
  function average(seconds: number): number {
    return 1 - powBinary64(10, (-6 * free) / seconds);
  }
  const unknown: IAutoMovieSoundAbsorption = {
    bands: room.bands?.map((
      { hz, reverberationTimeSeconds },
    ): IAutoMovieSoundAbsorption.IBand =>
      ({ hz, absorption: average(reverberationTimeSeconds) })) ??
      [{ hz: 1000, absorption: average(room.reverberationTimeSeconds) }],
  };
  const known: Map<string, IRoomEchoes.ILoss | null> = new Map();
  return (absorption): IRoomEchoes.ILoss | null => {
    const { bands }: IAutoMovieSoundAbsorption = absorption ?? unknown;
    const key: string = bands.map(({ hz, absorption: share }): string => `${hz}:${share}`).join();
    const held: IRoomEchoes.ILoss | null | undefined = known.get(key);
    if (held !== undefined) return held;
    const loss: IRoomEchoes.ILoss | null = bands.every(
      ({ absorption: share }): boolean => share >= 1,
    )
      ? null
      : {
          id: known.size,
          decibels: bandDecibels(
            bands.map(({ hz, absorption: share }) => ({
              hz,
              gain: Math.sqrt(1 - share),
            })),
          ),
        };
    known.set(key, loss);
    return loss;
  };
}
