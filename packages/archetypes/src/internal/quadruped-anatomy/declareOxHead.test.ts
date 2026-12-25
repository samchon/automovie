import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OX_COLORS } from "./OX_COLORS";
import { OX_EARS } from "./OX_EARS";
import { OX_HORNS } from "./OX_HORNS";
import { declareOxHead } from "./declareOxHead";

describe("declareOxHead", (): void => {
  test("declares per-horn and per-ear fits against head without waiving left-right collisions", (): void => {
    const fragment = declareOxHead(OX_HORNS, OX_EARS, OX_COLORS);
    const fits = fragment.fits ?? [];
    const pairs = fits.map(({ parts }) => parts);
    assert.deepEqual(pairs, [
      ["head", "leftHorn"],
      ["head", "rightHorn"],
      ["head", "leftEar"],
      ["head", "rightEar"],
    ]);
    for (const fit of fits) {
      const parts = fit.parts as readonly string[];
      assert.ok(!(parts.includes("leftHorn") && parts.includes("rightHorn")));
      assert.ok(!(parts.includes("leftEar") && parts.includes("rightEar")));
    }
  });

  test("computes overflow-safe horn seating depth for inner, origin, and outer horn bases", (): void => {
    for (const [apart, rise, expectedFactor] of [
      [0, 0, 1],
      [0.5, 0.5, 1 - Math.sqrt(0.5)],
      [1, 1, 0],
    ] as const) {
      const fragment = declareOxHead(
        { ...OX_HORNS, apart, rise },
        undefined,
        OX_COLORS,
      );
      const hornFit = fragment.fits![0]!;
      assert.deepEqual(hornFit.parts, ["head", "leftHorn"]);
      const depth = hornFit.depth as {
        operator: "+";
        left: { operator: "*"; left: number; right: { dimension: string } };
        right: number;
      };
      assert.equal(depth.operator, "+");
      assert.ok(
        Math.abs(depth.left.left - expectedFactor) <= 1e-12,
        `(${apart}, ${rise}): ${depth.left.left} vs ${expectedFactor}`,
      );
      assert.equal(depth.right, OX_HORNS.radius);
    }
  });
});
