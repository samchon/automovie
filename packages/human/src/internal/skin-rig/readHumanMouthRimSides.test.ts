import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanMouthRimSides } from "./readHumanMouthRimSides";

test("names no side of a skin without a mouth", (): void => {
  assert.deepEqual(
    [...readHumanMouthRimSides([0, 1, 2], [0, 0, 0, 0, 1, 0, 0, 1, 1], ["trunk"], [0, 0, 0, 0, 1, 0, 0, 1, 1])],
    [0, 0, 0],
  );
});

test.each([0, 1e-6, -1e-6])("names closed lips by the skin over them, whatever rounding leaves between their rims (%s)", (gap: number): void => {
  // Both rims run from corner 0 to corner 3 at one height, one through 1 and the other through 2.
  // The skin lies over 1 at 4 and under 2 at 5, and the lining closes the opening behind them at 6.
  const positions: number[] = [
    0, 0, -1, 0, 0, 0, 0, gap, 0, 0, 0, 1,
    0, 1, 0, 0, -1, 0, -1, 0, 0,
  ];
  const indices: number[] = [
    0, 1, 4, 1, 3, 4, 2, 0, 5, 3, 2, 5,
    1, 0, 6, 3, 1, 6, 0, 2, 6, 2, 3, 6,
  ];
  const coordinates: number[] = positions.map((_: number, i: number): number => (i === 18 ? 1 : 0));
  assert.deepEqual(
    [...readHumanMouthRimSides(indices, coordinates, ["head.mass", "mouth.sac"], positions)],
    [1, 1, -1, 1, 0, 0, 0],
  );
});
