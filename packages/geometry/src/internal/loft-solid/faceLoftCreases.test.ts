import assert from "node:assert/strict";
import { test } from "vitest";

import { faceLoftCreases } from "./faceLoftCreases";

test("both sides of a sharp rim support the normal even when the larger side dominates", () => {
  for (const height of [2, 8, 32]) {
    const positions = [0, 0, 0, 1, 0, 0, 0, height, 0, 0, 1, 1];
    const before = [...positions];
    const normals = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0];
    faceLoftCreases({
      positions, normals, faces: [[0, 1, 2], [1, 0, 3]],
      creased: [true, true, false, false], vertices: new Set([0]),
    });
    const [x, y, z] = normals;
    assert.ok(z! > 0 && y! - z! > 0);
    assert.ok(Math.abs(y! * y! + z! * z! - 1) < 1e-14);
    assert.equal(x, 0);
    assert.deepEqual(normals.slice(3), [0, 0, 1, 0, 0, 1, 0, 1, 0]);
    assert.deepEqual(positions, before);
  }
});

test("skips computing face areas for creased faces that touch none of the requested vertices", () => {
  const extraFaces: number = 80;
  const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 1, 1];
  const normals: number[] = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0];
  const creased: boolean[] = [true, true, false, false];
  const faces: number[][] = [[0, 1, 2], [1, 0, 3]];
  for (let i: number = 0; i < extraFaces; ++i) {
    const base: number = positions.length / 3;
    positions.push(10 + i, 0, 0, 11 + i, 0, 0, 10 + i, 1, 0);
    normals.push(0, 0, 1, 0, 0, 1, 0, 0, 1);
    creased.push(true, false, false);
    faces.push([base, base + 1, base + 2]);
  }
  let reads: number = 0;
  const countedPositions = new Proxy(positions, {
    get(target, key, receiver): unknown {
      if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  faceLoftCreases({
    positions: countedPositions,
    normals,
    faces,
    creased,
    vertices: new Set([0]),
  });
  // Only the 2 faces containing vertex 0 should read positions (< 80 reads vs > 1000 across all 82 faces).
  assert.ok(reads < 80, `expected < 80 position reads for 2 incident faces, got ${reads}`);
  assert.ok(normals[2]! > 0 && normals[1]! > 0);
});
