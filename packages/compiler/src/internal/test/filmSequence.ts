import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";

/** One stationary sphere, one fixed lens and a two-second production span. */
export function filmSequence(
  iso: number,
  shiftX: number,
  cameraZ: number = 4,
  travel: boolean = false,
  radius: number = 0.1,
): IAutoMovieSequence {
  const location: IAutoMovieCompilerLocation = { file: "fixed.ts", line: 1, column: 1 };
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const performance: IAutoMovieMotionPerformance = {
    type: "performance", id: "still", location,
    performers: [{
      id: "ball", location,
      source: {
        type: "spawn", frame,
        subject: {
          type: "model", id: "sphere", location, name: "Ball",
          draw: { family: "ball", units: {} },
          parts: [{ id: "root", shape: { type: "sphere", radius: 0.1 } }],
          physics: { mass: 1, material: "rubber" },
        },
      },
      actions: [{
        id: "rest", location, bindings: [],
        program: {
          type: "program", id: "hold", location,
          parameters: [
            { type: "seconds", name: "start", clock: "film", default: 0 },
            { type: "seconds", name: "end", clock: "film", default: 2 },
          ],
          commands: [{
            id: "pose", location, type: "hold", start: "start", end: "end",
            constant: {
              type: "transform", value: frame,
              channel: {
                type: "transform", entity: "ball", name: "root", fromFrame: "ball", toFrame: "world",
              },
            },
          }],
          outputs: ["pose"],
        },
      }],
    }],
  };
  const shot: IAutoMovieShot = {
    type: "shot", id: "fixed", location, name: null,
    scene: { type: "scene", id: "stage", location, name: null, performance },
    source: {
      start: { type: "second", seconds: 0, location },
      end: { type: "second", seconds: 2, location },
    },
    subjects: [],
    placement: {
      type: "fixed", location, frame: { position: { x: 0, y: 0, z: cameraZ }, rotation: frame.rotation },
    },
    solve: { type: "track", location },
    lens: { location, focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX, shiftY: 0, near: 0.1, far: 100 },
    focus: { type: "distance", location, metres: 4 },
    exposure: { location, aperture: 4, shutter: 1 / 48, iso, circleOfConfusion: 0.03 },
    clearance: travel ? {
      type: "push", radius, location, safe: { type: "point", location, point: { x: 0, y: 0, z: 2 } },
    } : { type: "refuse", radius, location },
    lightSet: null,
  };
  return {
    type: "sequence", id: "film", location, name: "Still", rate: { numerator: 24, denominator: 1 },
    entries: [{ type: "play", id: "play", location, shot, playbackRate: 1, trim: null, transition: null }],
  };
}
