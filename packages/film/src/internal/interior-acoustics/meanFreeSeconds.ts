import type { IAutoMovieProductionAcousticResponse } from "@automovie/interface";

/**
 * Mean time between two reflections in a room, seconds.
 *
 * The mean path is four times the volume over the surface.
 *
 * @reference [Smith, "Physical Audio Signal Processing"](https://ccrma.stanford.edu/~jos/pasp/Mean_Free_Path.html):
 *   section "Mean Free Path".
 * @param room The size of the room. Absent, the one that its reverberation time
 *   gives.
 */
export function meanFreeSeconds(
  room: IAutoMovieProductionAcousticResponse.IRoom | undefined,
  reverberationSeconds: number,
): number {
  if (!room) return FREE_TIME * reverberationSeconds;
  const { volumeCubicMeters, surfaceSquareMeters, speedOfSoundMetersPerSecond = 343 } = room;
  return (4 * volumeCubicMeters) / (surfaceSquareMeters * speedOfSoundMetersPerSecond);
}

/**
 * Mean time between two reflections over the reverberation time, for a room whose
 * surfaces absorb a fifth of the energy, by Eyring's equation. A hall with a long
 * reverberation is larger than a bathroom with a short one.
 */
const FREE_TIME: number = -Math.log(0.8) / Math.log(1e6);
