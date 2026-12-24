import assert from "node:assert/strict";
import { test } from "vitest";

import { pairFriction } from "../staging-reading/pairFriction";
import { readContactSliding } from "./readContactSliding";

test("a measured pair counts, else the mean of both, else the one that is stated", (): void => {
  const [oak, wool] = [{ id: "oak", friction: 0.6, sliding: 0.4 }, { id: "wool", friction: 0.8 }];
  // Wool states no friction in motion, so that at rest stands for it.
  assert.ok(Math.abs(readContactSliding(oak, wool)! - 0.6) < 1e-12 && Math.abs(pairFriction(oak, wool)! - 0.7) < 1e-12);
  for (const [one, other] of [[{ ...oak, pairs: [{ with: "wool", friction: 0.3, sliding: 0.2 }] }, wool], [oak, { ...wool, pairs: [{ with: "oak", friction: 0.3, sliding: 0.2 }] }]] as const)
    assert.deepEqual([readContactSliding(one, other), pairFriction(one, other)], [0.2, 0.3]);
  assert.equal(readContactSliding({ ...oak, pairs: [{ with: "wool", friction: 0.3 }] }, wool), 0.3);
  assert.deepEqual([readContactSliding(oak, { id: "bare" }), pairFriction({ id: "bare" }, wool), readContactSliding(undefined, wool)], [0.4, 0.8, 0.8]);
  assert.deepEqual([readContactSliding({ id: "bare" }, undefined), pairFriction({ id: "bare" }, undefined)], [null, undefined]);
});
