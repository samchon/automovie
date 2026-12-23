import assert from "node:assert/strict";
import { test } from "vitest";

import { roundSegments } from "./roundSegments";

test("a circle takes the fewest quarter splits whose sides stay a millimetre off it and turn twenty degrees", (): void => {
  for (const radius of [0.001, 0.05, 0.1, 0.25, 1, 10]) {
    const count: number = roundSegments(radius, 360);
    const holds = (sides: number): boolean => radius * (1 - Math.cos(Math.PI / sides)) <= 0.001 && 360 / sides <= 20;
    assert.equal(count % 4, 0);
    assert.ok(holds(count) && !holds(count - 4), `${radius} m takes ${count}`);
  }
});

test("a part of a circle takes no more sides than its own angle needs", (): void => {
  assert.deepEqual([20, 21, 60, 90].map((degrees) => roundSegments(0.01, degrees)), [1, 2, 3, 5]);
  // Without the angle limit a small circle is a square.
  assert.equal(roundSegments(0.002, 360, { turn: 90 }), 4);
});

test("sides that touch the circle keep their corners as close", (): void => {
  const count: number = roundSegments(3, 360, { touch: "face" });
  const corner = (sides: number): number => 3 * (1 / Math.cos(Math.PI / sides) - 1);
  assert.ok(corner(count) <= 0.001 && corner(count - 4) > 0.001);
});
