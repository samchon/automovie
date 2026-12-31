import assert from "node:assert/strict";
import { test } from "vitest";

import { SEPARATION_SIDES } from "./SEPARATION_SIDES";
import { prepareSeparationRound } from "./prepareSeparationRound";

test("a disc begins as the polygon whose sides touch it", () => {
  const radius = 2;
  const core = prepareSeparationRound([{ x: 0, y: 0, z: 0 }], { x: 0, y: 0, z: 1 }, radius, 0);
  const reach = radius / Math.cos(Math.PI / SEPARATION_SIDES);
  const { vertices } = core.disc!.outer;
  assert.equal(vertices.length, 3 * SEPARATION_SIDES);
  const angles: number[] = [];
  for (let i = 0; i < vertices.length; i += 3) {
    const [x, y, z] = [vertices[i]!, vertices[i + 1]!, vertices[i + 2]!];
    // A few roundings of one cosine, one sine and two products.
    assert.ok(Math.abs(Math.hypot(x, y) - reach) <= 8 * Number.EPSILON * reach);
    assert.ok(z === 0);
    angles.push(Math.atan2(y, x));
  }
  angles.sort((a, b) => a - b);
  for (let i = 1; i < angles.length; ++i)
    assert.ok(Math.abs(angles[i]! - angles[i - 1]! - (2 * Math.PI) / SEPARATION_SIDES) <= 8 * Number.EPSILON);
});
