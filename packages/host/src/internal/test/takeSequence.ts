import type {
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
  return {
    type: "sequence", id: "film", name: "Film",
    rate: { numerator: 24, denominator: 1 },
    entries: ids.map((id: string, index: number): IAutoMovieSequenceShot => {
      const shot: IAutoMovieShot = {
        type: "shot", id, name: null,
        scene: {
          type: "scene", id: "studio", name: null,
          staging: takeStaging(seconds), environment: null,
        },
        source: {
          start: { type: "second", seconds: 0 },
          end: { type: "second", seconds },
        },
        subjects: [],
        placement: {
          type: "fixed",
          frame: {
            position: { x: 0, y: 0, z: 4 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        solve: { type: "track" },
        lens: {
          focalLength: 50, sensorWidth: 36, sensorHeight: 24,
          shiftX: 0, shiftY: 0, near: 0.1, far: 100,
        },
        focus: { type: "distance", metres: 4 },
        exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
        clearance: { type: "refuse", radius: 0.1 },
        lightSet: null,
      };
      return {
        type: "play", id: "play-" + index, shot,
        trim: null, transition: null, playbackRate: 1,
      };
    }),
  };
}
