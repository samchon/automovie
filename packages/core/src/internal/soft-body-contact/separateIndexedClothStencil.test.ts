import assert from "node:assert/strict";
import { it } from "vitest";

import { prepareIndexedClothSelfContact } from "./prepareIndexedClothSelfContact";
import { separateIndexedClothStencil } from "./separateIndexedClothStencil";

it("certifies a diagonal gap only while the whole point path stays outside the face", () => {
  const p = { x: 0, y: 0, z: 0 };
  const b = { x: 1, y: 0, z: 0 };
  const c = { x: 0, y: 1, z: 0 };
  const d = { x: 1, y: 1, z: 0 };
  // The face lies in x + y >= 1. Its axis-aligned box contains p.
  const near = { x: 0.25, y: 0.25, z: 0 };
  assert.equal(separateIndexedClothStencil(p, b, c, d, near, b, c, d, 1, 0.125), true);
  assert.equal(separateIndexedClothStencil(p, b, c, d, d, b, c, d, 1, 0.125), false);
});

it("separates staggered parallel edges unless one moves through the other", () => {
  const a = { x: 0, y: 0, z: 0 };
  const b = { x: 1, y: 1, z: 0 };
  const c = { x: 0.5, y: 1, z: 0 };
  const d = { x: 1.5, y: 2, z: 0 };
  // Overlap on the centre line, but x - y differs by half a metre.
  assert.ok(separateIndexedClothStencil(a, b, c, d, a, b, c, d, 2, 0.125));
  assert.ok(!separateIndexedClothStencil(
    a, b, c, d, a, b, { ...c, y: 0 }, { ...d, y: 1 }, 2, 0.125,
  ));
});

const project: ReturnType<ReturnType<typeof prepareIndexedClothSelfContact>> =
  prepareIndexedClothSelfContact({
    count: 4,
    triangles: [],
    edges: [[0, 1], [2, 3]],
    thickness: 1 / 16,
    friction: 0,
  })();

it("keeps swept interior contact between edges separated at both ends", () => {
  const position: Float64Array = Float64Array.of(
    -1, 0, 1, 1, 0, 1, 0, -1, 0, 0, 1, 0,
  );
  const predicted: Float64Array = position.slice();
  predicted[2] = -1;
  predicted[5] = -1;
  assert.deepEqual(
    project({ position, predicted, inverseMass: Float64Array.of(1, 1, 0, 0) }),
    { faces: 0, edges: 1, swept: 1 },
  );
  assert.equal(predicted[2], 1 / 8);
  assert.equal(predicted[5], 1 / 8);
});

it("preserves the segment solver refusal for an unrepresentable squared span", () => {
  const position: Float64Array = Float64Array.of(
    0, 0, 0, 1e-199, 0, 0, -1, 0.25, 0, 0.25, -1, 0,
  );
  assert.throws(
    () => project({
      position,
      predicted: position.slice(),
      inverseMass: Float64Array.of(1, 1, 0, 0),
    }),
    /nonzero scaled span/,
  );
});
