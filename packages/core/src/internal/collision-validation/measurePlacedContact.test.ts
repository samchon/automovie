import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measurePlacedContact } from "./measurePlacedContact";

const identity = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("measurePlacedContact", (): void => {
  test("leaves an absent sample unsupported", (): void => {
    const result = measurePlacedContact({ kind: "support", path: "$", maxGap: 1, maxSlip: 1 });
    assert.ok(!result.success);
    assert.deepEqual(result.value, { type: "unsupported" });
    assert.deepEqual(result.errors.map(({ kind, path }) => [kind, path]), [["coverage", "$.sample"]]);
  });

  test("routes a support and a grip to their own measurement", (): void => {
    const support = measurePlacedContact({
      kind: "support",
      path: "$",
      maxGap: 1,
      maxSlip: 1,
      sample: { point: { x: 0, y: 0.5, z: 0 }, frame: identity, anchor: { x: 0, y: 0, z: 0 } },
    });
    assert.ok(support.success && support.value.type === "measured" && support.value.kind === "support" && support.value.gap === 0.5);
    const grip = measurePlacedContact({
      kind: "grip",
      path: "$",
      maxDistance: 1,
      maxAngle: 1,
      sample: { hand: identity, prop: { ...identity, position: { x: 0, y: 0, z: 0.25 } }, expected: identity },
    });
    assert.ok(grip.success && grip.value.type === "measured" && grip.value.kind === "grip" && grip.value.distance === 0.25);
  });
});
