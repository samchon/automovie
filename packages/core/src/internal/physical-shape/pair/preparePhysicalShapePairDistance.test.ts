import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePhysicalShapePairDistance } from "./preparePhysicalShapePairDistance";
import { readPhysicalShapeWires } from "./readPhysicalShapeWires";

function cubeHull(id: string, half: number): IAutoMoviePhysicalShapeHull {
  return {
    id,
    kind: "hull",
    material: "solid",
    transform: POSE,
    points: [
      { x: -half, y: -half, z: -half },
      { x: half, y: -half, z: -half },
      { x: -half, y: half, z: -half },
      { x: half, y: half, z: -half },
      { x: -half, y: -half, z: half },
      { x: half, y: -half, z: half },
      { x: -half, y: half, z: half },
      { x: half, y: half, z: half },
    ],
  };
}

describe("physical shape pair distance", () => {
  it("returns the signed sphere gap and preserves an already lower bound", () => {
    const a: IAutoMoviePhysicalShapeSphere = {
      id: "a",
      kind: "sphere",
      material: "solid",
      radius: 0.5,
      transform: POSE,
    };
    const distance = preparePhysicalShapePairDistance(a, { ...a, id: "b", radius: 0.25 });
    assert.equal(distance(POSE, at(1.5)), 0.75);
    assert.equal(distance(POSE, at(0.25)), -0.5);
    assert.equal(distance(POSE, at(1.5), 0.25), 0.25);
  });

  it("matches analytic separated, surface-penetrating, and core-penetrating distances for hulls, boxes, and capsules", () => {
    const hullA: IAutoMoviePhysicalShapeHull = cubeHull("ha", 0.5);
    const hullB: IAutoMoviePhysicalShapeHull = cubeHull("hb", 0.5);
    const hullGap = preparePhysicalShapePairDistance(hullA, hullB);
    // Face-to-face separation: centres 2.5 m apart, half-extents 0.5 + 0.5 => 1.5 m.
    assert.ok(Math.abs(hullGap(POSE, at(2.5)) - 1.5) < 1e-9);
    // Early-exit with tighter `best` preserves `best`.
    assert.equal(hullGap(POSE, at(2.5), 0.4), 0.4);
    // Corner-to-corner diagonal separation: (2, 2, 2) minus (1, 1, 1) => sqrt(3).
    assert.ok(
      Math.abs(
        hullGap(POSE, { ...POSE, position: { x: 2, y: 2, z: 2 } }) -
          Math.sqrt(3),
      ) < 1e-9,
    );
    // Core penetration: smaller hull (half 0.4) embedded 0.1 m inside larger hull (half 0.5) at x = 0.6.
    const smallHullGap = preparePhysicalShapePairDistance(
      cubeHull("small", 0.4),
      hullB,
    );
    assert.ok(Math.abs(smallHullGap(POSE, at(0.6)) - -0.1) < 1e-9);

    const capsule: IAutoMoviePhysicalShapeCapsule = {
      id: "cap",
      kind: "capsule",
      material: "solid",
      halfLength: 0.5,
      radius: 0.2,
      transform: POSE,
    };
    const capHull = preparePhysicalShapePairDistance(capsule, hullB);
    // Separated: x = 1.2 => core gap 0.7 - 0.2 = 0.5.
    assert.ok(Math.abs(capHull(POSE, at(1.2)) - 0.5) < 1e-9);
    // Surface penetrating while capsule core is still outside hull: x = 0.6 => 0.1 - 0.2 = -0.1.
    assert.ok(Math.abs(capHull(POSE, at(0.6)) - -0.1) < 1e-9);
    // Core penetrating: x = 0.3 => -0.2 - 0.2 = -0.4.
    assert.ok(Math.abs(capHull(POSE, at(0.3)) - -0.4) < 1e-9);

    const box: IAutoMoviePhysicalShapeBox = {
      id: "box",
      kind: "box",
      material: "solid",
      halfExtents: { x: 0.4, y: 0.4, z: 0.4 },
      transform: POSE,
    };
    const boxHull = preparePhysicalShapePairDistance(box, hullB);
    assert.ok(Math.abs(boxHull(POSE, at(2.0)) - 1.1) < 1e-9);
    assert.ok(Math.abs(boxHull(POSE, at(0.6)) - -0.1) < 1e-9);
  });

  it("keeps the ordered box edges and signed corner coordinates", () => {
    const wires = readPhysicalShapeWires({
      id: "box",
      kind: "box",
      material: "solid",
      halfExtents: { x: 1, y: 2, z: 3 },
      transform: POSE,
    });
    assert.equal(wires.segments.length, 12);
    assert.equal(wires.radius, 0);
    assert.deepEqual(wires.segments[0], [
      { x: -1, y: -2, z: -3 },
      { x: 1, y: -2, z: -3 },
    ]);
    assert.deepEqual(wires.segments[11], [
      { x: 1, y: 2, z: -3 },
      { x: 1, y: 2, z: 3 },
    ]);
  });
});

const POSE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function at(x: number): IAutoMovieRigidTransform {
  return { ...POSE, position: { x, y: 0, z: 0 } };
}
