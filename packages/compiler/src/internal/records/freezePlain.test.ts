import assert from "node:assert/strict";
import { test } from "vitest";

import { freezePlain } from "./freezePlain";

test("what an earlier call looked through is not looked through again for a value around it", (): void => {
  const run = (isShared: boolean): number => {
    let reads: number = 0;
    const leaf: object = { value: 1 };
    const bytes: Uint8Array = Uint8Array.of(1);
    const inner: object = {
      get leaf(): object {
        ++reads;
        return leaf;
      },
    };
    const open: object = { bytes };
    const pure: Set<object> = new Set();
    const spine: Set<object> = new Set();
    const seen: Map<object, boolean> = new Map();
    const into = { pure, spine, ...(isShared && { seen }) };
    assert.equal(freezePlain(inner, into), true);
    assert.equal(freezePlain(open, into), false);
    const around: object = { inner };
    const mixed: object = { inner, open };
    assert.equal(freezePlain(around, into), true);
    // The second value takes over that a part of it can still change.
    assert.equal(freezePlain(mixed, into), false);
    assert.deepEqual([...pure], [leaf, inner, around]);
    assert.deepEqual([...spine], [open, mixed]);
    for (const item of [leaf, inner, open, around, mixed]) assert.ok(Object.isFrozen(item));
    return reads;
  };
  assert.equal(run(true), 1);
  assert.equal(run(false), 3);
});
