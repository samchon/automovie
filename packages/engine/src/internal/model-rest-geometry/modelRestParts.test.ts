import type { IAutoMovieMesh, IAutoMovieModel, IAutoMovieModelPart, IAutoMovieSkeleton, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { modelRestParts } from "./modelRestParts";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const UNIT = { x: 1, y: 1, z: 1 };
const YAW = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function mesh(positions: number[], indices: number[] | null = null): IAutoMovieMesh {
  return { positions, normals: null, uvs: null, indices, skin: null, targets: [] };
}

function part(
  id: string,
  positions: number[],
  attachedBone: IAutoMovieModelPart["attachedBone"],
  transform: IAutoMovieTransform | null,
  indices: number[] | null = null,
): IAutoMovieModelPart {
  return { id, name: null, geometry: { type: "mesh", mesh: mesh(positions, indices) }, material: null, attachedBone, transform };
}

// The hips stand at (0, 1, 0) turned 90 degrees about +y; the spine sits 0.5 above them,
// so a spine-local (1, 0, 0) lands on (0, 1.5, -1).
const SKELETON: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    { bone: "hips", parent: null, rest: { translation: { x: 0, y: 1, z: 0 }, rotation: YAW, scale: UNIT }, constraint: null },
    { bone: "spine", parent: "hips", rest: { translation: { x: 0, y: 0.5, z: 0 }, rotation: IDENTITY, scale: UNIT }, constraint: null },
  ],
};

function model(parts: IAutoMovieModelPart[], skeleton: IAutoMovieSkeleton | null = SKELETON): IAutoMovieModel {
  return { id: "model", name: null, origin: "generated", parts, skeleton, body: null, materials: [], asset: null };
}

// A free part scaled by (2, 1, 1) and lifted by (0, 0, 1); a part worn on the spine; a mirrored part.
const PARTS: IAutoMovieModelPart[] = [
  part("free", [1, 0, 0, 0, 2, 0], null, { translation: { x: 0, y: 0, z: 1 }, rotation: IDENTITY, scale: { x: 2, y: 1, z: 1 } }),
  part("worn", [1, 0, 0], "spine", null),
  part("mirrored", [1, 1, 1], null, { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: -1, y: 1, z: 1 } }, [0, 0, 0]),
];

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${axis}: received ${actual[axis]}, expected ${expected[axis]}`);
}

describe("modelRestParts", () => {
  test("groups the placed vertices by part with each part's indices and mirroring", () => {
    const parts = modelRestParts(model(PARTS));
    assert.deepEqual(parts.map((entry) => [entry.points.length, entry.indices, entry.mirrored]), [
      [2, null, false],
      [1, null, false],
      [1, [0, 0, 0], true],
    ]);
    close(parts[1]!.points[0]!, { x: 0, y: 1.5, z: -1 });
  });

  test("returns no parts for a model without parts", () => {
    assert.deepEqual(modelRestParts(model([])), []);
  });
});
