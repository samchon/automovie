import assert from "node:assert/strict";
import { test } from "vitest";

import { tautString } from "./tautString";

test("a straight string settles once per resolution and measures every final bar", (): void => {
  const ends = [0, 1].map((x) => ({ x, y: 0, z: 0 }));
  let reads = 0;
  const fit = tautString(ends, false, 64, {
    ball: null,
    meet: (a, b, within) => {
      reads++;
      assert.equal(within, 0.125 + 1e-8);
      assert.ok(a().x < b().x);
    },
  }, 0.125, 1e-8);
  assert.equal(reads, 2 * (16 + 32 + 64));
  assert.equal(fit.depth, 0);
  assert.equal(fit.drift, 0);
  assert.deepEqual(fit.touches, Array.from({ length: 64 }, () => null));
  assert.deepEqual(fit.points, Array.from({ length: 65 }, (_, i) => ({ x: i / 64, y: 0, z: 0 })));
});
