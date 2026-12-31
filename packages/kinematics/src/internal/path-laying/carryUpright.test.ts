import assert from "node:assert/strict";
import { test } from "vitest";

import { carryUpright } from "./carryUpright";

const near = (one: number, other: number, message: string): void =>
  assert.ok(Math.abs(one - other) < 1e-12, `${message}: ${one} is not ${other}`);

test.each([32, 64])("a transported axis reaches its goal by the eased step over %i units in either direction", (count) => {
  const up = { x: 0, y: 1, z: 0 };
  const ahead = { x: 1, y: 0, z: 0 };
  for (const sign of [1, -1]) {
    const { read } = carryUpright(ahead, ahead, 0, sign * count, up, { x: 0, y: 0, z: 1 });
    for (let i = 0; i <= 16 * count; ++i) {
      const u = i / (16 * count);
      // On a straight way only the quarter turn from +Y to +Z about +X is left.
      const angle = Math.PI / 2 * u * u * (3 - 2 * u);
      const pace = 3 * Math.PI * u * (1 - u) / (sign * count);
      const { upright, change } = read({ ahead, change: { x: 0, y: 0, z: 0 }, rests: 0 }, sign * i / 16);
      near(upright.x, 0, "axis x");
      near(upright.y, Math.cos(angle), "axis y");
      near(upright.z, Math.sin(angle), "axis z");
      near(change.y, -pace * Math.sin(angle), "change y");
      near(change.z, pace * Math.cos(angle), "change z");
    }
  }
});

test("without a goal the axis turns with the way by the least turn, and its sizes hold", () => {
  const first = { x: 1, y: 0, z: 0 };
  const rate = 0.25;
  const [from, to] = [2, 4];
  const headingAt = (at: number) => {
    const angle = rate * (at - from);
    return {
      ahead: { x: Math.cos(angle), y: Math.sin(angle), z: 0 },
      change: { x: -rate * Math.sin(angle), y: rate * Math.cos(angle), z: 0 },
      rests: 0 as const,
    };
  };
  for (const start of [{ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }]) {
    const carried = carryUpright(first, headingAt(to).ahead, from, to, start, null);
    for (const at of [2, 2.3, 3, 3.7, 4]) {
      const angle = rate * (at - from);
      const { upright, change } = carried.read(headingAt(at), at);
      // The way turns about +Z, so that axis stays and the one across it turns by the same angle.
      near(upright.x, -start.y * Math.sin(angle), "axis x");
      near(upright.y, start.y * Math.cos(angle), "axis y");
      near(upright.z, start.z, "axis z");
      near(change.x, -start.y * rate * Math.cos(angle), "change x");
      near(change.y, -start.y * rate * Math.sin(angle), "change y");
      near(change.z, 0, "change z");
    }
    // Over the share of the interval from 2.5 to 3.5 both turn by a quarter of a radian.
    const sizes = [1, rate, rate * rate, rate * rate * rate, rate * rate * rate * rate] as const;
    carried.bounds(sizes, 2.5, 3.5).forEach((size, order) =>
      assert.ok(size >= sizes[order]!, `derivative ${order} is at least ${sizes[order]}, not ${size}`));
  }
});
