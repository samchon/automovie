import type {
  IAutoMovieRigidTransform,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";

import { stillBall } from "./stillBall";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** One fixed lens before the ball that stands still. */
export function stillFilm(
  iso: number,
  shiftX: number,
  cameraZ: number = 4,
): IAutoMovieSequence {
  const shot: IAutoMovieShot = {
    type: "shot", id: "fixed", name: null,
    scene: { type: "scene", id: "stage", name: null, staging: stillBall("still"), environment: null },
    source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } },
    subjects: [],
    placement: {
      type: "fixed", frame: { position: { x: 0, y: 0, z: cameraZ }, rotation: STILL.rotation },
    },
    solve: { type: "track" },
    lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX, shiftY: 0, near: 0.1, far: 100 },
    focus: { type: "distance", metres: 4 },
    exposure: { aperture: 4, shutter: 1 / 48, iso, circleOfConfusion: 0.03 },
    clearance: { type: "refuse", radius: 0.1 },
    lightSet: null,
  };
  return {
    type: "sequence", id: "film", name: "Still", rate: { numerator: 24, denominator: 1 },
    entries: [{ type: "play", id: "play", shot, playbackRate: 1, trim: null, transition: null }],
  };
}
