import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { circleArc } from "./circleArc";
import { circleControls } from "./circleControls";

describe("circleControls", (): void => {
  test("four arcs are the known circle of four cubics", (): void => {
    const k: number = (4 * (Math.SQRT2 - 1)) / 3;
    const { handle } = circleArc(1);
    assert.ok(Math.abs(handle - k) <= 2 * Number.EPSILON);
    const known: [number, number][] = [[1, 0], [1, -k], [k, -1], [0, -1], [-k, -1], [-1, -k], [-1, 0], [-1, k], [-k, 1], [0, 1], [k, 1], [1, k]];
    const ring: [number, number][] = circleControls(1, handle);
    assert.equal(ring.length, known.length);
    ring.forEach(([x, z], i): void => assert.ok(Math.hypot(x - known[i]![0], z - known[i]![1]) <= 4 * Number.EPSILON, String(i)));
  });

  test("the radius departs by at most the stated miss, and nearly reaches it", (): void => {
    for (const arcs of [1, 2, 3]) {
      const { handle, miss } = circleArc(arcs);
      const ring: [number, number][] = circleControls(arcs, handle);
      assert.equal(ring.length, 12 * arcs);
      let worst: number = 0;
      for (let arc: number = 0; arc < 4 * arcs; ++arc)
        for (let i: number = 0; i <= 1000; ++i) {
          const u: number = i / 1000, w: number = 1 - u;
          const share: number[] = [w * w * w, 3 * w * w * u, 3 * w * u * u, u * u * u];
          let x: number = 0, z: number = 0;
          share.forEach((s, c): void => {
            const at: [number, number] = ring[(3 * arc + c) % ring.length]!;
            x += s * at[0];
            z += s * at[1];
          });
          worst = Math.max(worst, Math.abs(Math.hypot(x, z) - 1));
        }
      assert.ok(worst <= miss + 4 * Number.EPSILON && worst >= 0.999 * miss, String(arcs));
    }
  });
});
