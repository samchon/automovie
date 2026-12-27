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
