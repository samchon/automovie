import type {
  IAutoMovieRigidTransform,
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
