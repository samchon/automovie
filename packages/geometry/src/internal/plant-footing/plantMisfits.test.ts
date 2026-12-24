import assert from "node:assert/strict";
import { test } from "vitest";

import { footingFaults } from "./footingFaults";
import { plantMisfits } from "./plantMisfits";
import { slopeAngle } from "./slopeAngle";

test("the angle of a normal goes from level ground over a wall to a ceiling", (): void => {
  const angles = [{ x: 0, y: 2, z: 0 }, { x: 0, y: 1, z: 1 }, { x: -3, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }].map(slopeAngle);
  for (const [i, expected] of [0, 45, 90, 180].entries()) assert.ok(Math.abs(angles[i]! - expected) <= 1e-12, `${angles[i]}`);
});

test("a plant on a bound stands, and one past it is told with both numbers", (): void => {
  const footing = { slope: { least: 0, most: 20 }, depth: { least: 0.1, most: 0.6 } };
  assert.deepEqual(plantMisfits(footing, { slope: 20, depth: 0.1, size: 1 }), []);
  assert.deepEqual(plantMisfits(footing, { slope: 30, depth: 1, size: 1 }), [
    { measure: "slope", measured: 30, excess: 10, reason: "needs 0 to 20 degrees of slope, not 30" },
    { measure: "depth", measured: 1, excess: 0.4, reason: "needs 0.1 to 0.6 m of water, not 1" },
  ]);
  assert.deepEqual(plantMisfits(footing, { slope: null, depth: null, size: 1 }), []);
});

test("the dry part grows with the plant", (): void => {
  assert.deepEqual(plantMisfits({ dry: 0.5 }, { slope: null, depth: 0.75, size: 2 }), []);
  assert.deepEqual(plantMisfits({ dry: 0.5 }, { slope: null, depth: 0.75, size: 1 }).map(({ measure, excess }) => [measure, excess]),
    [["dry", 0.25]]);
});

test("a range that is turned round is told and still read", (): void => {
  const footing = { slope: { least: 20, most: 0 }, dry: -1 };
  assert.deepEqual(footingFaults(footing).map(({ field, value }) => [field, value]), [["slope", 0], ["dry", -1]]);
  assert.deepEqual(plantMisfits({ slope: footing.slope }, { slope: 10, depth: 0, size: 1 }), []);
  assert.deepEqual(footingFaults({ slope: { least: 60, most: 180 }, depth: { least: 0, most: 5 }, dry: 0 }), []);
});
