import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareModelAddress } from "./prepareModelAddress";

test("placed models share lookup within one read and respect nearer bindings in a new read", () => {
  const chain = [
    { type: "environment", id: "building" },
    { type: "environment", id: "room" },
  ] as const;
  for (const n of [20, 40]) {
    for (const level of [0, 1, 2, -1, 0]) {
      const resolve = prepareModelAddress();
      let calls = 0;
      const exists = (scope: readonly unknown[]) => {
        ++calls;
        return scope.length === level;
      };
      for (let i = 0; i < n; ++i) {
        assert.deepEqual(resolve("model", "a", chain, true, exists), level === 2 ? chain : undefined);
        assert.deepEqual(resolve("model", "a", chain, false, exists),
          level >= 0 ? chain.slice(0, level) : undefined);
      }
      assert.equal(calls, 3 - Math.max(0, level));
      assert.equal(resolve("model", "b", chain, false, () => false), undefined);
      assert.equal(resolve("other", "a", chain, false, () => false), undefined);
      assert.equal(resolve("model", "a", [{ type: "environment", id: "other" }], true, () => false), undefined);
    }
  }
});
