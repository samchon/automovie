import type {
  IAutoMovieCompilerLocation,
  IAutoMovieSequence,
  IAutoMovieSequenceShot,
  IAutoMovieShot,
} from "@automovie/interface";

import { takeStaging } from "./takeStaging";

/** Two uninterrupted establishing shots with independent occurrences. */
export function takeSequence(
  ids: readonly string[] = ["A", "B"],
  seconds: number = 2,
): IAutoMovieSequence {
  const location: IAutoMovieCompilerLocation = { file: "take.mjs", line: 1, column: 1 };
  return {
    type: "sequence", id: "film", name: "Film", location,
    rate: { numerator: 24, denominator: 1 },
    entries: ids.map((id: string, index: number): IAutoMovieSequenceShot => {
      const shot: IAutoMovieShot = {
        type: "shot", id, location, name: null,
        scene: {
          type: "scene", id: "studio", name: null, location,
          staging: takeStaging(seconds), environment: null,
        },
        source: {
          start: { type: "second", seconds: 0, location },
          end: { type: "second", seconds, location },
        },
        subjects: [],
        placement: {
          type: "fixed", location,
          frame: {
            position: { x: 0, y: 0, z: 4 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        solve: { type: "track", location },
        lens: {
          location, focalLength: 50, sensorWidth: 36, sensorHeight: 24,
          shiftX: 0, shiftY: 0, near: 0.1, far: 100,
        },
        focus: { type: "distance", location, metres: 4 },
        exposure: { location, aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
        clearance: { type: "refuse", location, radius: 0.1 },
        lightSet: null,
      };
      return {
        type: "play", id: "play-" + index, location, shot,
        trim: null, transition: null, playbackRate: 1,
      };
    }),
  };
}
