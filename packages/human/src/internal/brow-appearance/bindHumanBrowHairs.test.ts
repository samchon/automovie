import assert from "node:assert/strict";
import { test } from "vitest";

import { bindHumanBrowHairs } from "./bindHumanBrowHairs";

test("a brow uses the depth at the hair regardless of triangle corner order", () => {
  const positions = [0.02, 0, 0, 0, 0, 0.02, 0, 0.02, 0];
  for (const indices of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
    const samples = new Float64Array([0.005, 0.007, 0, 0.015, 0.002, 0]);
    const { corners, weights, missing } = bindHumanBrowHairs({ positions, indices }, samples, 1, 0);
    assert.equal(missing, 0);
    for (const [i, expected] of [0.008, 0.003].entries()) {
      let depth = 0;
      for (let k = 3 * i; k < 3 * i + 3; ++k) depth += positions[3 * corners[k]!]! * weights[k]!;
      assert.ok(Math.abs(depth - expected) < 1e-12);
    }
    const one = new Float64Array([0.001, 0.001, 0]);
    assert.equal(bindHumanBrowHairs({ positions, indices }, one, 1, 0, 0.01).missing, 1);
    assert.equal(bindHumanBrowHairs({ positions, indices }, one, 1, 0).missing, 0);
  }
});

test("bare brow vertices find their nearest bound neighbour via the grid without scanning all vertices", () => {
  // Skin covers z in [0, 0.05], y in [0, 0.01].
  const positions = [
    0.02, 0, 0,
    0.02, 0, 0.05,
    0.02, 0.01, 0.05,
    0.02, 0.01, 0,
  ];
  const indices = [0, 1, 2, 0, 2, 3];
  const boundCount = 240;
  const bareCount = 20;
  const total = boundCount + bareCount;
  const rawPlaces = new Float64Array(3 * total);
  for (let i = 0; i < boundCount; ++i) {
    rawPlaces[3 * i] = 0.0002 + (0.0496 * i) / (boundCount - 1);
    rawPlaces[3 * i + 1] = 0.001 + 0.008 * ((i * 37) % 100) / 100;
    rawPlaces[3 * i + 2] = 0.0001;
  }
  // Place bare vertices just beyond the right edge z > 0.05 so their nearest bound vertices sit near the right end.
  for (let i = 0; i < bareCount; ++i) {
    const at = boundCount + i;
    rawPlaces[3 * at] = 0.0505 + 0.0002 * i;
    rawPlaces[3 * at + 1] = 0.002 + 0.0003 * i;
    rawPlaces[3 * at + 2] = 0.0001;
  }
  // Count reads of the distant left half of bound vertices (indices 0..99).
  let distantReads = 0;
  const distantLimit = 3 * 100;
  const places = new Proxy(rawPlaces, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key) && Number(key) < distantLimit) ++distantReads;
      return Reflect.get(target, key);
    },
  });
  const support = bindHumanBrowHairs({ positions, indices }, places, 1, 0.02);
  assert.equal(support.missing, bareCount);
  // Every bare vertex must inherit the exact nearest bound vertex's barycentric support.
  for (let i = 0; i < bareCount; ++i) {
    const at = boundCount + i;
    let best = 0;
    let bestDist = Infinity;
    for (let b = 0; b < boundCount; ++b) {
      const dx = rawPlaces[3 * b]! - rawPlaces[3 * at]!;
      const dy = rawPlaces[3 * b + 1]! - rawPlaces[3 * at + 1]!;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    }
    for (let k = 0; k < 3; ++k) {
      assert.equal(support.corners[3 * at + k], support.corners[3 * best + k]);
      assert.equal(support.weights[3 * at + k], support.weights[3 * best + k]);
    }
  }
  // Distant bound vertices are read only during initial bounding, binding and bucketing (~6 reads each),
  // never during the 20 bare vertices' ring searches (which would add 20 * 100 * 2 = 4000 reads).
  assert.ok(distantReads <= 10 * 100, `expected bounded reads of distant vertices, got ${distantReads}`);
});
