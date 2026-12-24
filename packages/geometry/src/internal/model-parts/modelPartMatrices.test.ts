import { AutoMovieGeometryMatrix4 } from "../../math/algebra/AutoMovieGeometryMatrix4";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModel, IAutoMovieModelPart, IAutoMovieSkinRig, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { modelPartMatrices } from "./modelPartMatrices";

const transformPoint = AutoMovieGeometryMatrix4.transformPoint;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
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
const RIG: IAutoMovieSkinRig = {
  rig: {
    type: "rig",
    id: "rig",
    links: ["hips", "spine"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [{
      id: "spine", parent: "hips", child: "spine",
      frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: IDENTITY },
      motion: { type: "axes", axes: [] },
    }],
  },
  root: { position: { x: 0, y: 1, z: 0 }, rotation: YAW },
};
const SHIFT: IAutoMovieTransform = { translation: { x: 1, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 2, y: 2, z: 2 } };

function model(parts: IAutoMovieModelPart[], rig: IAutoMovieSkinRig | null = RIG): IAutoMovieModel {
  return { id: "model", name: null, origin: "generated", parts, skeleton: null, ...(rig && { rig }), body: null, materials: [], asset: null };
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

  test("carries a worn part by the place of its link at rest after its own transform", () => {
    const worn = part("worn", [0, 0, 0], "spine", null);
    const shifted = part("shifted", [0, 0, 0], "spine", SHIFT);
    const matrices = modelPartMatrices(model([worn, shifted]));
    close(transformPoint(matrices.get(worn)!, { x: 1, y: 0, z: 0 }), { x: 0, y: 1.5, z: -1 });
    // The part moves (0, 0, 0) to (1, 0, 0) before the spine frame.
    close(transformPoint(matrices.get(shifted)!, { x: 0, y: 0, z: 0 }), { x: 0, y: 1.5, z: -1 });
  });

  test("leaves a part on a missing link or on a model without a rig with its own transform", () => {
    const lost = part("lost", [0, 0, 0], "head", null);
    assert.equal(modelPartMatrices(model([lost])).get(lost), null);
    const loose = part("loose", [0, 0, 0], "spine", SHIFT);
    close(transformPoint(modelPartMatrices(model([loose], null)).get(loose)!, { x: 0, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
  });
});
