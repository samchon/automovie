import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import { deriveHumanLidMargins } from "./deriveHumanLidMargins";
import { prepareHumanLidShelf } from "./prepareHumanLidShelf";

test("a continuous lid returns expression control to the skin at the outer rim", () => {
  const { influence } = deriveHumanLidMargins({
    owners: ["eye.left", "head.mass"],
    positions: [
      0, 0, 0.01, 0, 0.003, 0.02, 0, 0, 0.03, 0, -0.004, 0.02,
      0.001, 0.003, 0.02, 0.002, 0.006, 0.02, 0.003, 0.009, 0.02,
    ],
    coordinates: [
      0, 4, 0, 0, 4, 1, 0, 4, 2, 0, 4, 3, 0, 3, 1, 0, 1.5, 1, 1, 0, 0,
    ],
    indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 4, 5, 6],
  }, { "eye.left": { anterior: 3, posterior: 4 } });
  assert.equal(influence.get(4), 1);
  assert.equal(influence.get(5), 0.5);
  assert.equal(influence.get(6), 0);
});

test("a generated blink turns the shelf and leaves its orbital attachment in place", () => {
  const points = new Map<number, IHumanLidPoint>();
  const coordinates: number[] = [];
  for (const [i, y] of [2, 2.25, 5, 9].entries()) {
    const x: number = i === 0 ? 12 : 13;
    points.set(i, {
      rest: [x / 1000, y / 1000, 0],
      gap: (Math.hypot(x, y) - 12) / 1000,
      elevation: Math.atan2(y, x), latitude: 0,
      spread: 0, turn: i === 0 ? -0.3 : 0, roll: 0, lift: 0,
    });
    coordinates.push(0, 4 - i, 0);
  }
  prepareHumanLidShelf(points, new Map([[0, [2, 1]]]), coordinates,
    new Map([[0, 0.5]]), 0.5, new Set([3]), 3);
  const rotation = (i: number): number => points.get(i)!.turn + points.get(i)!.roll;
  assert.equal(rotation(1), rotation(0));
  assert.equal(rotation(3), 0);
  assert.ok(rotation(1) < rotation(2) && rotation(2) < rotation(3));
});
