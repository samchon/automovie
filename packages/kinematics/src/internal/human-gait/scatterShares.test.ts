import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { test } from "vitest";

import { scatterShares } from "./scatterShares";

function sum(shares: readonly number[]): number {
  return shares.reduce((all: number, one: number): number => all + one, 0);
}

test("shares are log-normal about 1 with the stated deviation, and make up the whole", () => {
  const shares = scatterShares(6, 0.15, (k) => k % 2 ? 1 : -1);
  assert.ok(nclose(sum(shares), 6, 1e-12));
  // One deviation up over one down is exp(2 s), s^2 = ln(1 + 0.15^2).
  assert.ok(nclose(shares[1]! / shares[0]!, Math.exp(2 * Math.sqrt(Math.log(1 + 0.15 ** 2))), 1e-12));
  assert.deepEqual(scatterShares(3, 0, () => 5), [1, 1, 1]);
  // No draw reaches 0, however low it is.
  assert.ok(scatterShares(2, 0.5, (k) => k ? 0 : -9)[0]! > 0);
});

test("a bound narrows every share and keeps their whole", () => {
  const draw = (k: number): number => [2, -1, 0, -1][k]!;
  const free = scatterShares(4, 0.3, draw), bound = scatterShares(4, 0.3, draw, 1.2);
  assert.ok(Math.max(...free) > 1.2);
  assert.ok(nclose(Math.max(...bound), 1.2, 1e-12) && nclose(sum(bound), 4, 1e-12));
  for (const [k, share] of bound.entries())
    assert.ok(nclose((share - 1) * (free[0]! - 1), (free[k]! - 1) * 0.2, 1e-12));
  assert.deepEqual(scatterShares(4, 0.3, draw, 1), [1, 1, 1, 1]);
});
