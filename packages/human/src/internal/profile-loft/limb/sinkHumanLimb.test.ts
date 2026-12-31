import assert from "node:assert/strict";
import { test } from "vitest";

import { sinkHumanLimb } from "./sinkHumanLimb";

test("only a buried section reads its depth, and only the root asks which sides dive", () => {
  for (const n of [24, 48]) {
    const reads = { root: 0, end: 0, sides: 0 };
    const tube = {
      girdle: 40, tipGirdle: 20,
      reach: {
        from: 0, root: 1, tip: 3, to: 4,
        get depth() {
          ++reads.root;
          return 0.5;
        },
        get tipDepth() {
          ++reads.end;
          return 0.25;
        },
        get sides() {
          ++reads.sides;
          return true as const;
        },
      },
    };
    for (const place of [1, 2, 3]) for (let i = 0; i < n; ++i)
      assert.equal(sinkHumanLimb(tube, place, 360 * i / n), 0);
    assert.deepEqual(reads, { root: 0, end: 0, sides: 0 });
    for (let i = 0; i < n; ++i) assert.equal(sinkHumanLimb(tube, 3.5, 360 * i / n), 1.25);
    assert.deepEqual(reads, { root: 0, end: n, sides: 0 });
    assert.equal(sinkHumanLimb(tube, 0.5, 90), 0);
    assert.equal(sinkHumanLimb(tube, 0.5, 0), 5);
    assert.deepEqual(reads, { root: 2, end: n, sides: 2 });
  }
});

test("both dives contribute in an overlap and a tip can use the root dimensions", () => {
  const tube = { girdle: 40, reach: { from: 0, root: 2, tip: 1, to: 3, depth: 0.5 } };
  assert.equal(sinkHumanLimb(tube, 1.5, 0), 2.5);
  assert.equal(sinkHumanLimb(tube, 3, 90), 20);
});
