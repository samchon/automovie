import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieSoundRoom } from "@automovie/interface";

import { SPEED_OF_SOUND } from "../interior-acoustics/SPEED_OF_SOUND";

/**
 * Amplitude of a room's reverberation for a source whose direct sound has the
 * amplitude one at `referenceMeters`.
 *
 * At the critical distance `r` the direct sound is as loud as the diffuse one:
 * `r² = A / (16 π)` for a source that radiates alike in all directions, with the
 * absorbing area `A = 24 ln(10) V / (c T)` of Sabine's equation. The diffuse
 * sound has the same level everywhere, so the ratio is the reference distance
 * over the critical one.
 *
 * @reference Kuttruff, "Room Acoustics", chapter 5, the diffuse sound field and
 *   the critical distance.
 */
export function roomSendGain(
  room: IAutoMovieSoundRoom,
  referenceMeters: number,
): number {
  const { volumeCubicMeters, speedOfSoundMetersPerSecond = SPEED_OF_SOUND } = room.size;
  const absorbing: number =
    (24 *
      Math.log(10) *
      volumeCubicMeters) /
      (speedOfSoundMetersPerSecond *
      room.reverberationTimeSeconds);
  return referenceMeters / Math.sqrt(absorbing / (16 * Math.PI)) *
    AutoMovieGeometryBinary64Operations.powBinary64(10, (room.gainDb ?? 0) / 20);
}
