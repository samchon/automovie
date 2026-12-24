import assert from "node:assert/strict";
import { test } from "vitest";

import { settleSweepVolume } from "./settleSweepVolume";

test("a volume that is kept is a success, and one that is not brings the nearest factor with its miss", () => {
  assert.deepEqual(settleSweepVolume(2, (f: number): number => 8 * f * f, 0), { success: true, value: 0.5 });
  const missed = settleSweepVolume(3, (): number => 2, 1e-6);
  assert.ok(!missed.success);
  assert.equal(missed.value, 1);
  assert.deepEqual(missed.errors.map(({ severity, value }) => [severity, value]), [["error", 2 / 3]]);
  assert.match(missed.errors[0]!.reason, /keeps the volume of the posed sweep/);
});
