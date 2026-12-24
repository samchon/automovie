import type {
  IAutoMovieRigidTransform,
  IAutoMovieSequence,
  IAutoMovieShot,
  IAutoMovieStaging,
} from "@automovie/interface";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A wooden ball of 0.1 m at the origin that nothing moves for two seconds. */
export function stillBall(id: string): IAutoMovieStaging {
  return {
    type: "staging", id, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "end" },
    bodies: [{
      id: "ball", fixed: true, start: { in: { type: "world" }, place: STILL },
      rig: {
        type: "rig", id: "ball",
        materials: [{ id: "wood", friction: 0.5, restitution: 0, compliance: 0 }],
        links: [{
          id: "ball", mass: null,
          solids: [{ kind: "sphere", id: "hull", material: "wood", radius: 0.1, transform: STILL }],
        }],
      },
    }],
    statements: [{ type: "instant", id: "end", at: { type: "second", second: 2 } }],
  };
}

/** One fixed lens before the ball that stands still. */
export function stillFilm(
  iso: number,
  shiftX: number,
  cameraZ: number = 4,
  travel: boolean = false,
  radius: number = 0.1,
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
    clearance: travel
      ? { type: "push", radius, safe: { type: "point", point: { x: 0, y: 0, z: 2 } } }
      : { type: "refuse", radius },
    lightSet: null,
  };
  return {
    type: "sequence", id: "film", name: "Still", rate: { numerator: 24, denominator: 1 },
    entries: [{ type: "play", id: "play", shot, playbackRate: 1, trim: null, transition: null }],
  };
}
