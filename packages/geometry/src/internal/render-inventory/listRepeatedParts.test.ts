import type {
  IAutoMovieGeometry,
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listRepeatedParts } from "./listRepeatedParts";

function box(width: number): IAutoMovieGeometry {
  return {
    type: "primitive",
    shape: { type: "box", width, height: 1, depth: 1 },
  };
}

function mesh(
  x: number,
  skin: IAutoMovieMesh["skin"] = null,
): IAutoMovieGeometry {
  return {
    type: "mesh",
    mesh: {
      positions: new Float32Array([0, 0, 0, x, 0, 0, 0, 1, 0]),
      normals: null,
      uvs: null,
      indices: [0, 1, 2],
      skin,
    },
  };
}

function part(
  geometry: IAutoMovieGeometry,
  material: string | null = null,
  attachedBone: string | null = null,
): IAutoMovieModelPart {
  return { id: "part", name: null, geometry, material, attachedBone, transform: null };
}

test("a part repeats the first one of its shape and material, on any link", (): void => {
  const skin: IAutoMovieMesh["skin"] = {
    joints: ["a"], boneIndices: [0, 0, 0], weights: [1, 1, 1], influences: 1,
  };
  assert.deepEqual(
    [...listRepeatedParts({
      parts: [
        part(box(1)), part(mesh(1)), part(box(2)), part(box(1), null, "link"),
        part(box(1), "steel"), part(mesh(2)), part(mesh(1), null, "link"), part(box(1), "steel"),
        // A skin shares nothing.
        part(mesh(1, skin)), part(mesh(1, skin)),
      ],
    })],
    [0, 1, 2, 0, 4, 5, 1, 4, 8, 9],
  );
});
