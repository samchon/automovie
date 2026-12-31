import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryRigidTransform } from "../../math/algebra/AutoMovieGeometryRigidTransform";
import { AutoMovieGeometrySkinning } from "../../skinning/AutoMovieGeometrySkinning";
import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";

test("shared operations turn packed directions both ways with an offset and aliased output", () => {
  const frames = new Float64Array([0, 0, 0, 1, 2, 3, 0.5, 0.5, 0.5, 0.5]);
  const out = frames.subarray(6, 9);
  AutoMovieGeometryRigidTransform.turnPlaced(frames, 3, 1, 2, 3, 5, out);
  assert.deepEqual([...out], [5, 2, 3]);
  frames.set([0.5, 0.5, 0.5], 6);
  AutoMovieGeometryRigidTransform.turnPlaced(frames, 3, -1, 5, 2, 3, out);
  assert.deepEqual([...out], [2, 3, 5]);
});

test("shared operations keep packed rotation rounding for ordinary frame inputs", () => {
  const placed = new Float64Array([0, 0, 0, 0.5, 0.5, 0.5, 0.5]);
  const out = new Float64Array(3);
  AutoMovieGeometryRigidTransform.turnPlaced(placed, 0, 1, 0.4, 0.2, 0.3, out);
  // The packed reader adds the three cross terms from left to right.
  assert.equal(out[0], 0.29999999999999993);
});

test("shared operations preserve extreme packed directions through a half turn", () => {
  const placed = new Float64Array([2, 3, 4, 0, 0, 1, 0]);
  const out = new Float64Array(3);
  for (const way of [1, -1] as const) {
    AutoMovieGeometryRigidTransform.turnPlaced(
      placed, 0, way, 1e308, -Number.MAX_VALUE, Number.MIN_VALUE, out,
    );
    assert.deepEqual([...out], [-1e308, Number.MAX_VALUE, Number.MIN_VALUE]);
  }
});

test("shared operations append nested errors before warnings with literal dollar signs", () => {
  const child = new AutoMovieGeometryViolationCollector();
  child.warn("range", "$.later", "warn", 0);
  child.push("range", "$.first", "bad", 1);
  const parent = new AutoMovieGeometryViolationCollector();
  AutoMovieGeometryViolationCollector.appendNested(parent, child.toValidation(), (path) => "$&" + path);
  assert.deepEqual(parent.items.map((item) => item.path), ["$&$.first", "$&$.later"]);
});

test("shared operations index shuffled bones once and prefer a matching hint", () => {
  for (const n of [8, 16]) {
    let reads = 0;
    const q = { x: 0, y: 0, z: 0, w: 1 };
    const bones = Array.from({ length: n }, (_, i) => ({
      get bone() { ++reads; return i === n - 1 ? "0" : String(i); },
      worldPosition: { x: 0, y: 0, z: 0 }, localRotation: q, worldRotation: { ...q },
    }));
    const read = AutoMovieGeometrySkinning.prepareBoneRotation(bones);
    assert.equal(read("0", n - 1), bones[n - 1]!.worldRotation);
    assert.equal(reads, 1);
    assert.equal(read("0", n), bones[0]!.worldRotation);
    assert.equal(reads, 1 + n);
    for (let i = 0; i < n - 1; ++i)
      assert.equal(read(String(i), n), bones[i]!.worldRotation);
    assert.throws(() => read("absent", n), /"absent", which the pose lacks/);
    assert.equal(reads, 1 + n);
    assert.equal(read("0", n - 1), bones[n - 1]!.worldRotation);
  }
});
