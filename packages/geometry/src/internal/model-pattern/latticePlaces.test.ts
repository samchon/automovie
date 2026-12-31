import assert from "node:assert/strict";
import { test } from "vitest";

import { latticePlaces } from "./latticePlaces";

test("rejects non-finite steps, shifts and directions before expanding a lattice", () => {
  const step = { x: 1, y: 0, z: 0 };
  const row = { x: 0, y: 1, z: 0 };
  const outline = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }];
  const rule = { type: "lattice" as const, step, row, fill: { outline } };
  for (const bad of [
    { ...rule, row: { ...row, y: NaN } },
    { ...rule, shifts: [Infinity], fill: { rows: 1, columns: 2 } },
    { ...rule, step: { ...step, x: 1e200 }, row: { ...row, y: 1e200 } },
    { ...rule, row: { ...row, y: 0 } },
    { ...rule, step: { ...step, x: 0 } },
  ]) assert.throws(() => latticePlaces(bad, outline, [{ x: 0, y: 0 }]), RangeError);
  assert.deepEqual(latticePlaces({ ...rule, step: { ...step, x: -1 } }, outline, [{ x: 0, y: 0 }]),
    [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }]);
});
