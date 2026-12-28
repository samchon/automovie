import type {
  IAutoMovieConstraintError,
  IAutoMovieSoundAbsorption,
  IAutoMovieSoundRoom,
} from "@automovie/interface";

import type { IFacePlane } from "../early-reflections/IFacePlane";
import { facePlane } from "../early-reflections/facePlane";
import { SPEED_OF_SOUND } from "../interior-acoustics/SPEED_OF_SOUND";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { roomSendGain } from "./roomSendGain";

/** Name every value of a room that no reverberation can be made from. */
export function soundRoomFindings(
  room: IAutoMovieSoundRoom,
  path: string,
  totalFrames: number,
  planes?: IFacePlane[],
): IAutoMovieConstraintError[] {
  const errors: IAutoMovieConstraintError[] = [];
  function demand(
    met: boolean,
    field: keyof IAutoMovieSoundRoom,
    expected: string,
    fix: string,
  ): void {
    if (!met) errors.push(productionSoundFinding("range", `${path}.${field}`, room[field], expected,
      `Sound room "${room.id}" has no reverberation with this value.`, fix));
  }
  function positive(value: number): boolean {
    return value > 0 && value < Infinity;
  }
  const { size, bands, startFrame = 0, endFrame = totalFrames } = room;
  demand(
    positive(size.volumeCubicMeters) && positive(size.surfaceSquareMeters) && positive(size.speedOfSoundMetersPerSecond ?? SPEED_OF_SOUND),
    "size",
    "A positive volume, surface and speed of sound.",
    "Measure the volume and the surface of the room.",
  );
  demand(
    positive(room.reverberationTimeSeconds),
    "reverberationTimeSeconds",
    "A positive time in seconds.",
    "Give the time in which the room falls silent by 60 dB.",
  );
  // The level is an exponent of ten, so its amplitude can overflow. It is measured from the size
  // and the time above, so a room without them has none.
  demand(
    errors.length > 0 || roomSendGain(room, 1) < Infinity,
    "gainDb",
    "A level in decibels whose amplitude is a number.",
    "Lower the level, or omit it.",
  );
  demand(bands === undefined || (bands.length > 0 && bands.every((
    band,
    i,
  ): boolean =>
    positive(band.hz) && band.hz > (bands[i - 1]?.hz ?? 0) && positive(band.reverberationTimeSeconds))),
  "bands", "One or more bands of rising frequencies and positive times.", "Order the bands by frequency, or omit them.");
  demand(
    Number.isSafeInteger(startFrame) && startFrame >= 0,
    "startFrame",
    "A whole film frame.",
    "Start the room on a frame of the film.",
  );
  demand(
    Number.isSafeInteger(endFrame) && endFrame > startFrame,
    "endFrame",
    "A whole film frame after `startFrame`.",
    "End the room after its first frame.",
  );
  const { faces = [], reflections = 1 } = room;
  function measured(absorption: IAutoMovieSoundAbsorption | null): boolean {
    return absorption === null || (absorption.bands.length > 0 && absorption.bands.every((
      { hz, absorption: share },
      i,
    ): boolean =>
      positive(hz) && hz > (absorption.bands[i - 1]?.hz ?? 0) && share >= 0 && share <= 1));
  }
  demand(
    faces.every(({ outline }): boolean => {
      const plane: IFacePlane | null = facePlane(outline);
      const valid: boolean =
        plane !== null &&
        outline.every((corner): boolean => Math.abs(plane.depth(corner)) <= FLAT);
      if (valid && planes !== undefined) planes.push(plane!);
      return valid;
    }),
    "faces",
    "Outlines in one plane each, with an area.",
    "Take the faces from the building, or split a bent one.",
  );
  demand(faces.every(({ absorption, patches = [] }): boolean => measured(absorption) &&
    patches.every((patch): boolean => patch.outline.length > 2 && measured(patch.absorption))),
  "faces", "Absorption bands of rising frequencies with shares from 0 to 1, and patches of three or more corners.",
  "Give the measured shares, or null where they are not known.");
  demand(
    Number.isSafeInteger(reflections) && reflections >= 0,
    "reflections",
    "A whole number of reflections.",
    "Trace one or two reflections, or none.",
  );
  return errors;
}

/** Metres by which a corner of a face may lie off its plane, far below a wavelength that is heard. */
const FLAT: number = 0.01;
