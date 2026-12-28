import assert from "node:assert/strict";
import { test } from "vitest";

import { splitLoftFaces } from "./splitLoftFaces";

/** Unit square in the plane of X and Y, seen counter-clockwise from Z. */
const SQUARE: readonly number[] = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0];

test("a quad splits along the diagonal whose triangles face their normals, though both have the same worst corner", () => {
  // The sums over 0, 1, 2 and 0, 2, 3 point to -0.4 along Z, those over 1, 2, 3 and 1, 3, 0 to 1.
  const normals: number[] = [0.8, 0, -0.6, 0.6, 0, 0.8, 0.8, 0, -0.6, 0.6, 0, 0.8];
  assert.deepEqual(splitLoftFaces({ positions: SQUARE, normals, faces: [[0, 1, 2, 3]] }), {
    indices: [1, 2, 3, 1, 3, 0], turned: [],
  });
});

test("a quad that lies turned over whichever way it splits is told once, and a sound one beside it is not", () => {
  const normals: number[] = Array.from({ length: 4 }, () => [0, 0, 1]).flat();
  const back: readonly number[] = [3, 2, 1, 0];
  let reads = 0;
  const tracked = new Proxy(normals, {
    get(target, key, receiver): unknown {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const { indices, turned } = splitLoftFaces({ positions: SQUARE, normals: tracked, faces: [[0, 1, 2], back] });
  assert.deepEqual(indices, [0, 1, 2, 3, 2, 1, 3, 1, 0]);
  assert.ok(reads <= 3 * (3 + 4), `read ${reads} normal components`);
  assert.equal(indices.length, 9);
  assert.deepEqual(turned, [back]);
});

test("two quads between the same two cells split apart, and the one that then turns over is told", () => {
  // The second quad is hollow at the corner 2, so only its diagonal from 0 to 2 faces up, which the first quad has.
  const positions: number[] = [...SQUARE, 3, 1, 0, 1, 3, 0];
  const normals: number[] = Array.from({ length: 6 }, () => [0, 0, 1]).flat();
  const second: readonly number[] = [0, 4, 2, 5];
  const { indices, turned } = splitLoftFaces({ positions, normals, faces: [[0, 1, 2, 3], second] });
  assert.deepEqual(indices.slice(0, 6), [0, 1, 2, 0, 2, 3]);
  assert.deepEqual(indices.slice(6), [4, 2, 5, 4, 5, 0]);
  assert.deepEqual(turned, [second]);
});

test("a quad avoids splitting along an existing boundary edge of another face", () => {
  // Triangle [0, 2, 4] already uses boundary edge (0, 2); quad [0, 1, 2, 3] must take diagonal (1, 3)
  // so edge (0, 2) is not duplicated into a non-manifold edge.
  const positions: number[] = [...SQUARE, 0, 2, 0];
  const normals: number[] = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
  const { indices, turned } = splitLoftFaces({
    positions,
    normals,
    faces: [[0, 1, 2, 3], [0, 2, 4]],
  });
  assert.deepEqual(indices.slice(0, 6), [1, 2, 3, 1, 3, 0]);
  assert.deepEqual(turned, []);
});
