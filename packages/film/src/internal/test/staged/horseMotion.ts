import type { IAutoMovieRigidTransform, IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";

/** The hips of the four legs in the axes of the trunk, metres. The head is toward +x. */
const LEGS = [["foreLeft", 0.6, 0.2], ["foreRight", 0.6, -0.2], ["hindLeft", -0.6, 0.2], ["hindRight", -0.6, -0.2]] as const;

/** The marks that frame it: the poll, the dock of the tail and four hooves. */
export const HORSE_SITES: readonly string[] = ["poll", "dock", ...LEGS.map(([id]): string => `${id}Hoof`)];

/**
 * A horse that rests for 4 s with its trunk one metre above the ground.
 *
 * @param swings Degrees by which each leg swings about the axis across the trunk: both fore
 *   legs, then both hind legs, the left one first.
 */
export function horseMotion(swings: readonly [number, number, number, number]): IAutoMovieStagedMotion {
  function at(x: number, y: number, z: number): IAutoMovieRigidTransform {
    return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  }
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "horse", location: { file: "rigs.ts", line: 1, column: 1 }, materials: [{ id: "hide" }],
    links: [
      { id: "trunk", mass: null, solids: [{ kind: "box", id: "barrel", material: "hide", halfExtents: { x: 0.7, y: 0.25, z: 0.2 }, transform: at(0, 0, 0) }] },
      ...LEGS.map(([id]) => ({ id, mass: null, solids: [] })),
    ],
    joints: LEGS.map(([id, x, z]) => ({ id, parent: "trunk", child: id, frame: at(x, 0, z),
      motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] } })),
    sites: [
      { id: "poll", on: { type: "link", id: "trunk", frame: at(1.1, 0.8, 0) }, surface: { type: "point" } },
      { id: "dock", on: { type: "link", id: "trunk", frame: at(-0.75, 0.2, 0) }, surface: { type: "point" } },
      ...LEGS.map(([id]) => ({ id: `${id}Hoof`, on: { type: "link" as const, id, frame: at(0, -1, 0) }, surface: { type: "point" as const } })),
    ],
  } });
  assert.ok(rig.success);
  const times: Float64Array = Float64Array.of(0, 4);
  const interval = { start: 0, end: 4 };
  return {
    type: "staged-motion", staging: "test", digest: "", interval, relations: [], events: [], instants: [],
    curves: [
      { kind: "place", width: 3, times, coefficients: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0) },
      { kind: "attitude", width: 4, times, coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
    ],
    orders: [{ interval, bodies: Int32Array.of(0) }],
    bodies: [{ id: "horse", rig: rig.value, exists: [interval], coordinates: Int32Array.of(-1, -1, -1, -1), still: Float64Array.from(swings),
      placements: [{ type: "free", interval, place: 0, attitude: 1 }], loose: [] }],
  };
}
