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
