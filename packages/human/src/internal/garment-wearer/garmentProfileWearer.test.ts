import { nclose } from "@automovie/config";
import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryMeshInspectionOperations as SharedMeshInspection } from "@automovie/geometry";
const createMeshWindingQuery = SharedMeshInspection.createMeshWindingQuery;
import { garmentProfileWearer } from "./garmentProfileWearer";

const at = (x: number, y: number, z: number): IAutoMovieRigidTransform => ({
  position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 },
});
/** A quarter turn about Z lays local Y along -X. */
const LAID: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
const base = { material: "skin" };

function profile(
  segments: readonly (readonly [string, IAutoMovieRigidTransform, IAutoMoviePhysicalShape[]])[],
): IAutoMoviePhysicalProfile {
  return {
    id: "body",
    mass: segments.length,
    centerOfMass: { x: 0, y: 0, z: 0 },
    segments: segments.map(([bone, neutral, shapes]) => ({
      bone, neutral, shapes,
      mass: 1,
      centerOfMass: { x: 0, y: 0, z: 0 },
      inertia: { x: 1, y: 1, z: 1 },
      inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
    })),
    joints: [],
    materials: [],
    provenance: "synthetic",
  };
}

describe("garmentProfileWearer", () => {
  it("closes every collider outward at its place on the body", () => {
    const result = garmentProfileWearer(profile([
      ["hips", at(0, 1, 0), [
        { ...base, id: "pelvis", kind: "box", transform: at(0, 0.05, 0), halfExtents: { x: 0.15, y: 0.1, z: 0.08 } },
        { ...base, id: "belly", kind: "sphere", transform: at(0, 0.2, 0), radius: 0.1 },
      ]],
      ["leftUpperArm", { position: { x: 0.2, y: 1.4, z: 0 }, rotation: LAID }, [
        { ...base, id: "arm", kind: "capsule", transform: at(0, -0.15, 0), radius: 0.04, halfLength: 0.1 },
      ]],
      ["leftUpperLeg", at(0.5, 0, 0), [
        {
          ...base, id: "wedge", kind: "hull", transform: at(0, 0, 0),
          points: [[0, 0, 0], [0.3, 0, 0], [0, 0.3, 0], [0, 0, 0.3]].map(([x, y, z]) => ({ x: x!, y: y!, z: z! })),
        },
      ]],
    ]));
    assert.ok(result.success);
    const { positions, indices, joints } = result.value;
    assert.deepEqual(joints, {
      hips: { x: 0, y: 1, z: 0 }, leftUpperArm: { x: 0.2, y: 1.4, z: 0 }, leftUpperLeg: { x: 0.5, y: 0, z: 0 },
    });

    // Each edge is walked once each way, so every part is closed.
    const edges: Set<string> = new Set();
    for (let i: number = 0; i < indices.length; ++i) {
      const key: string = `${indices[i]}:${indices[i % 3 === 2 ? i - 2 : i + 1]}`;
      assert.ok(!edges.has(key));
      edges.add(key);
    }
    for (const key of edges) assert.ok(edges.has(key.split(":").reverse().join(":")));

    const winding = createMeshWindingQuery({
      positions: Array.from(positions), indices: Array.from(indices), normals: null, uvs: null, skin: null,
    });
    const turns = (x: number, y: number, z: number): number => winding([x, y, z]).winding;
    assert.ok(nclose(turns(0.1, 1, 0), 1, 1e-9));
    // The belly overlaps the pelvis and both count.
    assert.ok(nclose(turns(0, 1.14, 0.01), 2, 1e-9));
    // Local -Y lies along +X, so the arm reaches out from the shoulder.
    assert.ok(nclose(turns(0.48, 1.4, 0), 1, 1e-9));
    assert.ok(nclose(turns(0.35, 1.45, 0), 0, 1e-9));
    assert.ok(nclose(turns(0.55, 0.05, 0.05), 1, 1e-9));
    assert.ok(nclose(turns(0.65, 0.15, 0.15), 0, 1e-9));
  });

  it("names a collider without volume", () => {
    const result = garmentProfileWearer(profile([["hips", at(0, 1, 0), [{
      ...base, id: "sheet", kind: "hull", transform: at(0, 0, 0),
      points: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => ({ x: x!, y: y!, z: 0 })),
    }]]]));
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.path, "segments[hips].shapes[sheet]");
  });
});
