import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectHumanSeal } from "./inspectHumanSeal";

function fixture() {
  return {
    positions: Float64Array.of(
      -1, -1, 0, 1, -1, 0, 0, 1, 0,
      0, -0.5, 1, 0, 0.5, 1, 0, 0, 2,
      -0.4, -0.2, 1, -0.2, -0.2, 1, -0.3, 0, 1,
    ),
    indices: Uint32Array.of(0, 1, 2, 3, 4, 5, 6, 7, 8),
    owners: Int32Array.of(0, 1, 2, 3, 4, 4, 5, 5, 5),
    parts: ["noseRim.right", "earCanal", "arm", "indextoe", "foot", "lipSlit"],
    boundaries: {
      "alar.right": Int32Array.of(0), earCanal: Int32Array.of(1), shoulder: Int32Array.of(2),
      "indextoe.web": Int32Array.of(3), "indextoe.root": Int32Array.of(3),
    },
  };
}

test("refitting a sealed surface retains every pair and both paths at a web endpoint", () => {
  const partial = fixture();
  const surface = { ...partial, pairedLipMargins: true as const };
  const { positions, indices } = surface;
  const inspect = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions: [...positions], indices: [...indices], normals: null, uvs: null, skin: null,
    physicalVertices: {
      sources: [{ domain: "construction", id: 0, count: 9 }],
      vertices: [...indices],
    },
  });
  assert.deepEqual(inspect(positions).crossings, []);
  // One face now pierces the base and one lies strictly inside it.
  positions[17] = -1;
  positions[20] = positions[23] = positions[26] = 0;
  const notes = inspectHumanSeal(surface, inspect);
  const base = "0 (noseRim.right[0] on alar.right, earCanal[1] on earCanal, arm[2] on shoulder)";
  assert.deepEqual(notes, [{
    node: "skin",
    contract: "nonadjacent skin triangles stay clear after lip sealing",
    detail: `2 strict crossings or coplanar overlaps: ${base} pierces 1 (indextoe[3] on indextoe.web/indextoe.root, `
      + `foot[4], foot[5]), ${base} overlaps 2 (lipSlit[6], lipSlit[7], lipSlit[8]).`,
  }]);
  assert.deepEqual(inspectHumanSeal(partial), notes);
});

test("lost or failed clearance cannot silently certify a complete seal", () => {
  const surface = { ...fixture(), pairedLipMargins: true as const };
  assert.throws(() => inspectHumanSeal(surface), /lost its pre-seal clearance query/u);
  const failure = new Error("Wrong position count.");
  assert.throws(() => inspectHumanSeal(surface, () => { throw failure; }), (error) =>
    error instanceof RangeError && error.cause === failure && error.message.includes(failure.message));
});
