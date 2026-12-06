import type { IAutoMovieModel, IAutoMovieModelPart, IAutoMovieSkeleton, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { modelPartPoints } from "./modelPartPoints";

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

describe("modelPartPoints", () => {
  test("places each part's vertices by its matrix, by part and all together", () => {
    const bare = part("bare", [1, 2, 3], null, null);
    const worn = part("worn", [1, 0, 0, 0, 0, 0], "spine", null);
    const { parts, all } = modelPartPoints(model([bare, worn]));
    assert.deepEqual(parts.get(bare), [{ x: 1, y: 2, z: 3 }]);
    const placed = parts.get(worn)!;
    assert.equal(placed.length, 2);
    close(placed[0]!, { x: 0, y: 1.5, z: -1 });
    close(placed[1]!, { x: 0, y: 1.5, z: 0 });
    assert.deepEqual(all, [...parts.get(bare)!, ...placed]);
  });

  test("returns empty collections for a model without parts", () => {
    const { parts, all } = modelPartPoints(model([]));
    assert.equal(parts.size, 0);
    assert.deepEqual(all, []);
  });
});
