import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { prepareHumanDrawSource } from "./prepareHumanDrawSource";

test("morph regions preserve both sides of a UV seam without rewriting Render indices", () => {
  const geometry = new THREE.BufferGeometry();
  const read = prepareHumanDrawSource([0, 1, 2, 0, 2, 3]);
  assert.deepEqual(read(geometry), Int32Array.of(0, 1, 2, 0, 2, 3));
  const region = Int32Array.of(5, 0, 3, 1);
  geometry.userData.automovieSourceVertices = region;
  const first = read(geometry);
  assert.deepEqual(first, Int32Array.of(3, 0, 0, 1));
  assert.equal(prepareHumanDrawSource()(geometry), region);
  assert.deepEqual(region, Int32Array.of(5, 0, 3, 1));
  assert.equal(read(geometry), first);
  geometry.userData.automovieSourceVertices = Int32Array.of(6);
  assert.throws(() => read(geometry), /Missing appearance vertex/u);
  assert.throws(() => prepareHumanDrawSource([-1]), /Invalid appearance vertex/u);
});

test("a textured source keeps its original rows when the whole unsplit draw is borrowed", () => {
  const whole = new THREE.BufferGeometry();
  const piece = new THREE.BufferGeometry();
  piece.userData.automovieSourceVertices = Int32Array.of(0, 1);
  const original = [1, 2, 1];
  const read = prepareHumanDrawSource(original);
  try {
    const order = read(whole);
    assert.ok(order instanceof Int32Array);
    original[0] = 3;
    assert.equal(read(whole), order);
    order[0] = 0;
    assert.deepEqual(read(piece), Int32Array.of(1, 2));
    assert.throws(() => read(whole), /changed.*appearance/iu);
    order[0] = 1;
    assert.equal(read(whole), order);
  } finally {
    whole.dispose();
    piece.dispose();
  }
});

test.each(["permutation", "missing", "borrowed result"] as const)(
  "a textured source detects a changed %s without retiring an unchanged seam or contact copy",
  (fault) => {
    const first = new THREE.BufferGeometry();
    const copy = new THREE.BufferGeometry();
    const other = new THREE.BufferGeometry();
    const read = prepareHumanDrawSource([2, 3, 2, 0, 1]);
    const region = Int32Array.of(0, 4, 1, 3);
    first.userData.automovieSourceVertices = region;
    copy.userData.automovieSourceVertices = region;
    other.userData.automovieSourceVertices = Int32Array.of(3, 4);
    try {
      const order = read(first);
      assert.ok(order instanceof Int32Array);
      assert.deepEqual(order, Int32Array.of(2, 1, 3, 0));
      // The seam uses a different UV row for the same physical point.
      region[0] = 2;
      assert.equal(read(copy), order);
      const second = read(other);
      assert.deepEqual(second, Int32Array.of(0, 1));
      if (fault === "permutation") region.set([4, 2]);
      else if (fault === "missing") region[0] = 5;
      else order[1] = 3;
      assert.throws(() => read(copy), /(?:changed|missing).*appearance/iu);
      assert.equal(read(other), second);
      region.set([0, 4]);
      order[1] = 1;
      assert.equal(read(first), order);
      assert.deepEqual(read(copy), Int32Array.of(2, 1, 3, 0));
    } finally {
      first.dispose();
      copy.dispose();
      other.dispose();
    }
  },
);
