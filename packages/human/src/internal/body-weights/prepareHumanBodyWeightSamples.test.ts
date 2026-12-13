import type { AutoMovieSkinJoint, AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanBodyWeightSamples } from "./prepareHumanBodyWeightSamples";

/**
 * @evidence contracts/development/common.md#meaningful-documentation Two samples within the coincidence tolerance can face opposite ways. The first entry in a spatial search need not be the one on the supported sheet.
 * @evidence contracts/development/testing.md#behavioral-verification Query the same midpoint from both sides and edge-on. Include coincident donors, a subnanometre gap and an ordinary pair with equal distances.
 * @evidence contracts/development/testing.md#independent-expectations Opposing donors have disjoint unit influences. Each outward direction selects its own bone. A perpendicular normal has no support and must leave the row empty for inpainting.
 */
test("preserves directional support at tied and coincident donors", (): void => {
  for (const halfGap of [0, 5e-10, 0.01]) {
    const read: ReturnType<typeof prepareHumanBodyWeightSamples> =
      prepareHumanBodyWeightSamples(
        [0, 0, -halfGap, 0, 0, halfGap],
        (row: Map<AutoMovieSkinJoint, number>, vertex: number, share: number): void => {
          row.set(vertex === 0 ? "hips" : "spine", share);
        },
        (vertex: number, normal: AutoMovieVector3Tuple): number =>
          Math.max(0, vertex === 0 ? -normal[2] : normal[2]),
      );
    for (const z of [-1, 1, 0]) {
      const row: Map<AutoMovieSkinJoint, number> = new Map();
      read([0, 0, 0], row, [z === 0 ? 1 : 0, 0, z]);
      assert.equal(row.size, z === 0 ? 0 : 1);
      if (z !== 0)
        assert.ok(
          Math.abs((row.get(z < 0 ? "hips" : "spine") ?? 0) - 1) < 1e-12,
          `half-gap ${halfGap} m, normal Z ${z}, row ${JSON.stringify([...row])}`,
        );
    }
  }
});
