import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModel, IAutoMovieModelPart, IAutoMovieSkeleton, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryProductionModelOperations as SharedProductionModel } from "@automovie/geometry";
const modelPartMatrices = SharedProductionModel.modelPartMatrices;

const transformPoint = AutoMovieGeometryMatrix4.transformPoint;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const UNIT = { x: 1, y: 1, z: 1 };
const YAW = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function part(id: string, positions: number[], attachedBone: IAutoMovieModelPart["attachedBone"], transform: IAutoMovieTransform | null): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "mesh", mesh: { positions, normals: null, uvs: null, indices: null, skin: null, targets: [] } },
    material: null,
    attachedBone,
    transform,
  };
}

// The hips stand at (0, 1, 0) turned 90 degrees about +y; the spine rests 0.5 above them,
// so a spine-local (1, 0, 0) lands on (0, 1.5, -1).
const SKELETON: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    { bone: "hips", parent: null, rest: { translation: { x: 0, y: 1, z: 0 }, rotation: YAW, scale: UNIT }, constraint: null },
    { bone: "spine", parent: "hips", rest: { translation: { x: 0, y: 0.5, z: 0 }, rotation: IDENTITY, scale: UNIT }, constraint: null },
  ],
};
const SHIFT: IAutoMovieTransform = { translation: { x: 1, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 2, y: 2, z: 2 } };

function model(parts: IAutoMovieModelPart[], skeleton: IAutoMovieSkeleton | null = SKELETON): IAutoMovieModel {
  return { id: "model", name: null, origin: "generated", parts, skeleton, body: null, materials: [], asset: null };
}

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${axis}: received ${actual[axis]}, expected ${expected[axis]}`);
}

describe("modelPartMatrices", () => {
  test("gives no matrix to a free part without a transform and the transform's to one with it", () => {
    const bare = part("bare", [0, 0, 0], null, null);
    const shifted = part("shifted", [0, 0, 0], null, SHIFT);
    const matrices = modelPartMatrices(model([bare, shifted]));
    assert.equal(matrices.get(bare), null);
    close(transformPoint(matrices.get(shifted)!, { x: 1, y: 1, z: 0 }), { x: 3, y: 2, z: 0 });
  });

  test("carries a worn part by its bone's rest frame after its own transform", () => {
    const worn = part("worn", [0, 0, 0], "spine", null);
    const shifted = part("shifted", [0, 0, 0], "spine", SHIFT);
    const matrices = modelPartMatrices(model([worn, shifted]));
    close(transformPoint(matrices.get(worn)!, { x: 1, y: 0, z: 0 }), { x: 0, y: 1.5, z: -1 });
    // The part moves (0, 0, 0) to (1, 0, 0) before the spine frame.
    close(transformPoint(matrices.get(shifted)!, { x: 0, y: 0, z: 0 }), { x: 0, y: 1.5, z: -1 });
  });

  test("leaves a part on a missing bone or a skeleton-less model with its own transform", () => {
    const lost = part("lost", [0, 0, 0], "head", null);
    assert.equal(modelPartMatrices(model([lost])).get(lost), null);
    const loose = part("loose", [0, 0, 0], "spine", SHIFT);
    close(transformPoint(modelPartMatrices(model([loose], null)).get(loose)!, { x: 0, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
  });
});
