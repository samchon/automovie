import assert from "node:assert/strict";
import { test } from "vitest";

import { garmentLeftAxis } from "./garmentLeftAxis";

test("equal distances keep the first supplied pair, and only a nearer pair changes the axis", (): void => {
  const joints = {
    a: { x: 1, y: 1, z: 0 }, b: { x: -1, y: 1, z: 0 },
    c: { x: 0, y: -1, z: 1 }, d: { x: 0, y: -1, z: -1 },
  };
  const pairs = [["a", "b"], ["c", "d"]] as const;
  for (const y of [1, 0, -1, 0]) {
    const axis = garmentLeftAxis({ joints, pairs }, { x: 0, y, z: 0 });
    assert.ok(axis.success);
    assert.deepEqual(axis.value, y < 0 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 });
  }
  assert.equal(garmentLeftAxis({ joints, pairs: [["a", "a"]] }).success, false);
});
