import assert from "node:assert/strict";
import { test } from "vitest";

import { settleVesselHeight } from "./settleVesselHeight";

test("one pass over the wet triangles confirms a height, a near miss takes two or three, and any seed ends in the volume", () => {
  // A square cup whose half width grows from 1 to 2 over a height of 1 holds `4 * ((1 + h)^3 - 1) / 3` below h.
  for (const n of [1, 8]) {
    // Its floor and top have an area of 4 and 16. Each of the four walls shows 3 from below: the lower
    // triangle, with one corner at the rim, 1 and the upper one 2.
    const corners: number[] = [0, 0, 0, 1, 1, 1];
    const areas: number[] = [-4, 16];
    for (let wall: number = 0; wall < 4 * n; ++wall) {
      corners.push(0, 0, 1, 0, 1, 1);
      areas.push(-1 / n, -2 / n);
    }
    let reads: number = 0;
    const shown: Float64Array = new Proxy(Float64Array.from(areas), {
      get(target, key): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const settle = (exact: number, seed: number): { readonly height: number; readonly passes: number } => {
      reads = 0;
      const height: number = settleVesselHeight(
        { corners: Int32Array.from(corners), volume: 28 / 3 },
        { heights: Float64Array.of(0, 1), shown },
        (4 * ((1 + exact) ** 3 - 1)) / 3,
        seed,
        4 * (1 + exact) ** 2,
        0,
        1,
      );
      // The top is dry in every pass.
      return { height, passes: reads / (8 * n + 1) };
    };
    for (const exact of [0.125, 0.5, 0.875]) {
      assert.deepEqual(settle(exact, exact), { height: exact, passes: 1 });
      const near = settle(exact, exact + 2 ** -18);
      assert.ok(near.passes === 2 || near.passes === 3, `${near.passes}`);
      // Halving the height of 1 ends within the allowed 2^-30 of the room after some thirty passes.
      for (const { height, passes } of [near, settle(exact, 0), settle(exact, 1)]) {
        assert.ok(Math.abs(height - exact) <= 1e-8, `${height} is not ${exact}`);
        assert.ok(passes <= 40, `${passes}`);
      }
    }
  }
});
