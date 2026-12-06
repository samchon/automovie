import type { IAutoMovieMark, IAutoMovieMesh, IAutoMovieMeshClearanceWitness } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { markMeshClearance } from "./markMeshClearance";

const triangle = (z: number): IAutoMovieMesh => ({
  positions: [0, 0, z, 1, 0, z, 0, 1, z],
  normals: null,
  uvs: null,
  indices: [0, 1, 2],
  skin: null,
});

const witness: IAutoMovieMeshClearanceWitness = { triangle: 0, backTriangle: 0, vertices: [0, 1, 2], weights: [-1, 1, 1], gap: -1 };

const mark = (proposal: IAutoMovieMeshClearanceWitness, front: IAutoMovieMesh = triangle(0)): IAutoMovieMark =>
  markMeshClearance({ path: "lid", front, axis: "z", witnesses: [proposal], anchor: null })[0]!;

describe("markMeshClearance", () => {
  test("draws each witness from its weighted front point down the axis by its gap", () => {
    // -1 (0, 0, 0) + (1, 0, 0) + (0, 1, 0) = (1, 1, 0); the gap -1 puts the back point at z = 1.
    const extrapolated: IAutoMovieMark = mark(witness);
    assert.deepEqual(extrapolated.shape, { type: "segments", points: [1, 1, 0, 1, 1, 1] });
    assert.deepEqual([extrapolated.flagged, extrapolated.anchor], [true, null]);
    const marks: IAutoMovieMark[] = markMeshClearance({
      path: "lid",
      front: triangle(0.5),
      axis: "x",
      witnesses: [{ ...witness, weights: [0, 1, 0], gap: 0.25 }, { ...witness, weights: [0, 0, 1], gap: 0 }],
      anchor: "box",
    });
    assert.deepEqual(
      marks.map((m: IAutoMovieMark): unknown => [m.path, m.kind, m.anchor, m.flagged, m.shape]),
      [
        ["lid/clearance/0", "clearance", "box", false, { type: "segments", points: [1, 0, 0.5, 0.75, 0, 0.5] }],
        ["lid/clearance/1", "clearance", "box", false, { type: "segments", points: [0, 1, 0.5, 0, 1, 0.5] }],
      ],
    );
  });

  test("refuses malformed fronts and witnesses and overflowed endpoints", () => {
    assert.throws(
      () => markMeshClearance({ path: "lid", front: { ...triangle(0), positions: [0, 0] }, axis: "z", witnesses: [], anchor: null }),
      /front positions must hold XYZ triples/,
    );
    assert.throws(() => mark({ ...witness, vertices: [0, 1] }), /witness 0 does not hold three vertices and three weights/);
    assert.throws(() => mark({ ...witness, vertices: [-1, 1, 2] }), /names vertex -1, outside the 3 vertices/);
    assert.throws(() => mark({ ...witness, vertices: [0, 1, 7] }), /names vertex 7/);
    assert.throws(() => mark({ ...witness, weights: [1, 0, 0], gap: -Number.MAX_VALUE }, triangle(Number.MAX_VALUE)), /overflowed endpoints/);
  });
});
