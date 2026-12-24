import assert from "node:assert/strict";
import { test } from "vitest";

import { wetHumanLips } from "./wetHumanLips";

test("the lip's colour reaches behind the rim and runs out inside the mouth", (): void => {
  // A strip of skin at the front, its rim at zero and the lining behind it, in steps of 0.25 mm.
  const steps: number = 40;
  const positions: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];
  for (let i: number = -4; i <= steps; ++i)
    for (const across of [0, 0.0005]) {
      positions.push(-0.00025 * i, 0, across);
      coordinates.push(i > 0 ? 1 : 0, 0, 0);
    }
  for (let v: number = 0; v + 3 < positions.length / 3; v += 2) indices.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
  const wet: Float32Array = wetHumanLips(coordinates, positions, indices, Uint8Array.of(0, 1));
  assert.ok(wet.subarray(0, 10).every((share: number): boolean => share === 0), "none on the skin itself");
  let last: number = 1;
  for (let i: number = 1; i <= steps; ++i) {
    const share: number = wet[2 * (i + 4)]!;
    // Lips at rest show the lining to a depth of 2.4 mm.
    if (0.25 * i <= 2.4) assert.equal(share, 1, `${0.25 * i} mm`);
    if (0.25 * i >= 5) assert.equal(share, 0, `${0.25 * i} mm`);
    assert.ok(share <= last && last - share < 0.2, `${last} to ${share}`);
    last = share;
  }
  // A lining that no lip meets keeps its own colour.
  assert.ok(wetHumanLips(coordinates.map((): number => 1), positions, indices, Uint8Array.of(0, 1))
    .every((share: number): boolean => share === 0));
});
