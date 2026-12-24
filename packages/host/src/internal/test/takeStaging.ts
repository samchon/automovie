import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStaging,
} from "@automovie/interface";

/** A ball that stays at the origin for so many seconds. */
export function takeStaging(seconds: number): IAutoMovieStaging {
  const location: IAutoMovieCompilerLocation = { file: "take.mjs", line: 1, column: 1 };
  return {
    type: "staging", id: "trial", location,
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null,
    end: { type: "instant", id: "stop" },
    bodies: [{
      id: "ball", location, fixed: true,
      start: {
        in: { type: "world" },
        place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      rig: {
        type: "rig", id: "sphere", location,
        links: [{ id: "ball", mass: null, solids: [] }],
      },
    }],
    statements: [{ type: "instant", id: "stop", location, at: { type: "second", second: seconds } }],
  };
}
