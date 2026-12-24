import assert from "node:assert/strict";
import { test } from "vitest";

import { turnKeepsDirection } from "./turnKeepsDirection";

const lerp = (a: number[], b: number[], u: number): number[] => a.map((x, k) => x + (b[k]! - x) * u);

test("tells a turn that passes zero from one that passes beside it", (): void => {
  const [a, d] = [[0, 0, 0, 1], [0, 0, 0, -1]];
  // Straight from an orientation to its negative, through zero at the half.
  assert.equal(turnKeepsDirection([a, lerp(a, d, 1 / 3), lerp(a, d, 2 / 3), d]), false);
  // The same way, held a thousandth off the origin at the half.
  const aside = 0.001 / 0.75;
  assert.equal(turnKeepsDirection([a, [0, aside, 0, 1 / 3], [0, aside, 0, -1 / 3], d]), true);
  // More than a half turn between two keys is no fault.
  assert.equal(turnKeepsDirection([a, [0, 2, 0, 1], [0, 2, 0, -1], d]), true);
  assert.equal(turnKeepsDirection([a, a, a, a]), true);
});
