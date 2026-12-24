import assert from "node:assert/strict";
import { test } from "vitest";

import { centreSpacing } from "./centreSpacing";
import { spreadCap } from "./spreadCap";

/** Points of a circle in the plane z = 0. */
function circle(radius: number, count: number): number[] {
  return Array.from({ length: count }, (_, i): number[] => {
    const angle: number = (2 * Math.PI * i) / count;
    return [radius * Math.cos(angle), radius * Math.sin(angle), 0];
  }).flat();
}

test("a square's corners lie one side apart", (): void => {
  assert.equal(centreSpacing([0, 0, 0, 2, 0, 0, 2, 2, 0, 0, 2, 0]), 2);
});

test("a cap is as dense as the points around it at every size", (): void => {
  const rim: number[] = circle(1, 48);
  const cap: number[] = spreadCap(rim, rim, 0.25);
  assert.ok(Math.hypot(cap[0]!, cap[1]!, cap[2]!) < 1e-12);
  const all: number[] = [...rim, ...cap];
  // Every added point keeps the spacing, and every place of the disc is near one.
  for (let i: number = rim.length; i < all.length; i += 3)
    for (let j: number = 0; j < all.length; j += 3)
      if (i !== j)
        assert.ok(Math.hypot(all[i]! - all[j]!, all[i + 1]! - all[j + 1]!) > 0.25 * (1 - 1e-8));
  for (let x: number = -1; x <= 1; x += 0.05)
    for (let y: number = -1; y <= 1; y += 0.05) {
      if (Math.hypot(x, y) > 1) continue;
      let least: number = Infinity;
      for (let i: number = 0; i < all.length; i += 3)
        least = Math.min(least, Math.hypot(x - all[i]!, y - all[i + 1]!));
      assert.ok(least < 0.375, `${x}, ${y} is ${least} from a point`);
    }
  for (const size of [0.01, 100]) {
    const other: number[] = spreadCap(rim.map((v) => v * size), rim.map((v) => v * size), 0.25 * size);
    assert.equal(other.length, cap.length);
    other.forEach((v, i): void => assert.ok(Math.abs(v / size - cap[i]!) < 1e-9));
  }
});

test("a rim narrower than the spacing holds its middle alone", (): void => {
  const rim: number[] = circle(0.2, 8);
  assert.equal(spreadCap(rim, rim, 0.25).length, 3);
});
