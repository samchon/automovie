import assert from "node:assert/strict";
import { test } from "vitest";

import { shareArrays } from "./shareArrays";

test("lays typed arrays out once in shared memory and leaves the caller's own alone", (): void => {
  const points: Float64Array = Float64Array.of(9, 1.5, -2, 9).subarray(1, 3);
  const counters: Int32Array = new Int32Array(new SharedArrayBuffer(4));
  const names: ReadonlyMap<string, number> = new Map([["hip", 1]]);
  const own = { points, again: [points, null], bones: Uint8Array.of(7), counters, names, clearance: 0.002 };
  const laid = shareArrays(own) as typeof own;
  assert.deepEqual(laid, own);
  assert.ok(laid.points.buffer instanceof SharedArrayBuffer);
  // Only the part that is seen is copied, and both places read it.
  assert.equal(laid.points.buffer.byteLength, 16);
  assert.equal(laid.again[0], laid.points);
  assert.ok(laid.bones.buffer instanceof SharedArrayBuffer);
  assert.equal(laid.counters, counters);
  assert.equal(laid.names, names);
  assert.ok(own.points.buffer instanceof ArrayBuffer);
  laid.points[0] = 4;
  assert.equal(points[0], 1.5);
});

test("keeps a circle of plain data", (): void => {
  const own: { name: string; self?: unknown } = { name: "ring" };
  own.self = own;
  const laid = shareArrays(own) as typeof own;
  assert.notEqual(laid, own);
  assert.equal(laid.self, laid);
});
