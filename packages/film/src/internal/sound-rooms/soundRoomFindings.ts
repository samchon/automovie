import type { IAutoMovieConstraintError, IAutoMovieSoundRoom } from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";

/** Name every value of a room that no reverberation can be made from. */
export function soundRoomFindings(
  room: IAutoMovieSoundRoom,
  path: string,
  totalFrames: number,
): IAutoMovieConstraintError[] {
  const errors: IAutoMovieConstraintError[] = [];
  function demand(met: boolean, field: keyof IAutoMovieSoundRoom, expected: string, fix: string): void {
    if (!met) errors.push(productionSoundFinding("range", `${path}.${field}`, room[field], expected,
      `Sound room "${room.id}" has no reverberation with this value.`, fix));
  }
  function positive(value: number): boolean {
    return value > 0 && value < Infinity;
  }
  const { size, bands, gainDb = 0, startFrame = 0, endFrame = totalFrames } = room;
  demand(positive(size.volumeCubicMeters) && positive(size.surfaceSquareMeters) && positive(size.speedOfSoundMetersPerSecond ?? 343),
    "size", "A positive volume, surface and speed of sound.", "Measure the volume and the surface of the room.");
  demand(positive(room.reverberationTimeSeconds),
    "reverberationTimeSeconds", "A positive time in seconds.", "Give the time in which the room falls silent by 60 dB.");
  demand(bands === undefined || (bands.length > 0 && bands.every((band, i): boolean =>
    positive(band.hz) && band.hz > (bands[i - 1]?.hz ?? 0) && positive(band.reverberationTimeSeconds))),
  "bands", "One or more bands of rising frequencies and positive times.", "Order the bands by frequency, or omit them.");
  demand(Number.isFinite(gainDb), "gainDb", "A finite level in decibels.", "Give a finite level, or omit it.");
  demand(Number.isSafeInteger(startFrame) && startFrame >= 0,
    "startFrame", "A whole film frame.", "Start the room on a frame of the film.");
  demand(Number.isSafeInteger(endFrame) && endFrame > startFrame,
    "endFrame", "A whole film frame after `startFrame`.", "End the room after its first frame.");
  return errors;
}
