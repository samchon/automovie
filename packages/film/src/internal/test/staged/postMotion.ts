import type { IAutoMovieRigidTransform, IAutoMovieStagedMotion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";

/**
 * A post of two sites one metre apart with an arm, whose ball of 0.2 m starts at
 * a place and keeps one velocity for 4 s.
 *
 * The arm turns about the up axis with a flag on it one metre along x, and rests
 * at 30 degrees.
 */
export function postMotion(start: IAutoMovieVector3, velocity: IAutoMovieVector3): IAutoMovieStagedMotion {
  const unturned: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "post", location: { file: "rigs.ts", line: 1, column: 1 }, materials: [{ id: "wood" }],
    links: [
      { id: "post", mass: null, solids: [{ kind: "sphere", id: "knob", material: "wood", radius: 0.2, transform: unturned }] },
      { id: "arm", mass: null, solids: [] },
    ],
    joints: [{ id: "arm", parent: "post", child: "arm", frame: unturned,
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] } }],
    sites: ([["top", "post", 0, 0.5], ["base", "post", 0, -0.5], ["flag", "arm", 1, 0]] as const).map(([id, link, x, y]) =>
      ({ id, on: { type: "link", id: link, frame: { ...unturned, position: { x, y, z: 0 } } }, surface: { type: "point" } })),
  } });
  assert.ok(rig.success);
  const times: Float64Array = Float64Array.of(0, 4);
  const interval = { start: 0, end: 4 };
  return {
    type: "staged-motion", staging: "test", digest: "", interval, relations: [], events: [], instants: [],
    curves: [
      { kind: "place", width: 3, times, coefficients: Float64Array.of(start.x, velocity.x, 0, 0, start.y, velocity.y, 0, 0, start.z, velocity.z, 0, 0) },
      { kind: "attitude", width: 4, times, coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
    ],
    orders: [{ interval, bodies: Int32Array.of(0) }],
    bodies: [{ id: "post", rig: rig.value, exists: [interval], coordinates: Int32Array.of(-1), still: Float64Array.of(30),
      placements: [{ type: "free", interval, place: 0, attitude: 1 }], loose: [] }],
  };
}
