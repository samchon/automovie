import assert from "node:assert/strict";
import { test } from "vitest";

import { digest } from "./digest";
import { encode } from "./encode";

test("canonical identity preserves SameValue, field presence and boundaries", (): void => {
  const values: unknown[] = [
    undefined, null, false, true, 0, -0, NaN, "", "\ud800", "\ufffd", {}, { a: undefined },
    [], Array(1), [undefined], ["ab", "c"], ["a", "bc"], new Map(), 0n,
    new Float32Array([0]), new Float64Array([0]), new Uint8Array(4), new ArrayBuffer(4),
  ];
  assert.equal(new Set(values.map(digest)).size, values.length);
  assert.equal(digest({ a: 1, b: 2 }), digest({ b: 2, a: 1 }));
  assert.equal(digest(new Map([[12, "a"], [2, "b"]])), digest(new Map([[2, "b"], [12, "a"]])));
  assert.notEqual(digest(new Float64Array([-0])), digest(new Float64Array([0])));
  assert.equal(digest(new Float32Array([NaN])), digest(new Float32Array(new Uint32Array([0xffc00001]).buffer)));
  assert.equal(digest(new Float64Array([NaN])), digest(new Float64Array(new BigUint64Array([0xfff8000000000012n]).buffer)));
});

test("identity observes a view while retention counts the entire owner once", (): void => {
  const data: Uint8Array = new Uint8Array([1, 2, 3, 4, 5]);
  assert.equal(digest(data.subarray(1, 3)), digest(new Uint8Array([2, 3])));
  assert.deepEqual([...encode([data.subarray(1, 3), data.subarray(2)]).owners.values()], [5]);
});
