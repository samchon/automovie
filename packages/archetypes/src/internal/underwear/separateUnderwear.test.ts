import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareUnderwearOwners } from "./prepareUnderwearOwners";
import { separateUnderwear } from "./separateUnderwear";

test("extreme cell coordinates retain a crossing and leave a distant triangle alone", (): void => {
  // Translate only the fixed coordinate. At this scale even a 1 mm cell
  // can have an index whose successor rounds to itself or exceeds binary64.
  for (const x of [0, 1e14, -1e14, Number.MAX_VALUE, -Number.MAX_VALUE]) {
    const anchors: number[] = [
      x, 0, 0, x, -0.001, 0, x, 0, 0.001,
      x, 0.001, 0, x, 0.002, 0, x, 0.001, 0.001,
      x, 0, 0.01, x, -0.001, 0.01, x, 0, 0.011,
    ];
    const excess: Float64Array = new Float64Array(27);
    for (const row of [0, 1, 2, 6, 7, 8]) excess[3 * row + 1] = 0.002;
    const indices: number[] = Array.from({ length: 9 }, (_, i: number): number => i);
    const scale: Float64Array = new Float64Array(9).fill(1);
    separateUnderwear(anchors, Float64Array.from(anchors), excess, scale,
      new Float64Array(9), indices, prepareUnderwearOwners(indices, 9), (): void => {});
    // The two leading corners traverse a 1 mm gap in half a step.
    for (const row of [0, 2]) assert.ok(scale[row]! > 0 && scale[row]! < 0.5);
    for (const row of [6, 7, 8]) assert.equal(scale[row], 1);
  }
});

test("a propagated share change rechecks a previously co-moving pair", (): void => {
  // Two pairs of parallel triangles 1 mm apart. The first pair collides.
  // The second translates together by 2 mm until the settle pass pins
  // one leading corner. The trailing corner now crosses it halfway.
  const anchors: number[] = [];
  const excess: number[] = [];
  for (const x of [0, 0.01])
    for (const z of [0, 0.001]) {
      anchors.push(x, 0, z, x + 0.001, 0, z, x, 0.001, z);
      for (let k: number = 0; k < 3; ++k)
        excess.push(0, 0, x === 0 && z > 0 ? 0 : 0.002);
    }
  const indices: number[] = Array.from({ length: 12 }, (_, i: number): number => i);
  const scale: Float64Array = new Float64Array(12).fill(1);
  separateUnderwear(anchors, Float64Array.from(anchors), Float64Array.from(excess),
    scale, new Float64Array(12), indices, prepareUnderwearOwners(indices, 12),
    (moved: Uint8Array): void => {
      if (!moved[0]) return;
      assert.equal(moved[6], 0);
      assert.equal(moved[9], 0);
      scale[9] = 0;
      moved[9] = 1;
    });
  assert.ok(scale[0]! > 0 && scale[0]! < 0.5);
  assert.ok(scale[6]! > 0 && scale[6]! < 0.5);
});
