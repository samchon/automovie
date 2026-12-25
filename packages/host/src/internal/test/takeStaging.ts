import type {
  IAutoMovieStaging,
} from "@automovie/interface";

/** A ball that stays at the origin for so many seconds. */
export function takeStaging(seconds: number): IAutoMovieStaging {
  return {
    type: "staging", id: "trial",
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null,
    end: { type: "instant", id: "stop" },
    bodies: [{
      id: "ball", fixed: true,
      start: {
        in: { type: "world" },
        place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      rig: {
        type: "rig", id: "sphere",
        links: [{ id: "ball", mass: null, solids: [] }],
      },
    }],
    statements: [{ type: "instant", id: "stop", at: { type: "second", second: seconds } }],
  };
}
