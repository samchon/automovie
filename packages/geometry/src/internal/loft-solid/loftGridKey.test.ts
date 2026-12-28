import assert from "node:assert/strict";
import { test } from "vitest";

import { loftGridKey } from "./loftGridKey";

test("keeps distinct exact keys and roundtrips at unsafe binary64 span 2^18 and compact span 2^17", () => {
  // First unsafe power-of-two span: 2^18 = 262144, wide = 262145.
  // Packed `(200000 * 262145 + 0) * 262145` exceeds 2^53 and rounds z=0 and z=1 together.
  const wideUnsafe: number = 262144 + 1;
  const unsafe = loftGridKey(wideUnsafe);
  const k0 = unsafe.encode(200000, 0, 0);
  const k1 = unsafe.encode(200000, 0, 1);
  assert.notEqual(k0, k1);
  assert.deepEqual(unsafe.decode(k0), [200000, 0, 0]);
  assert.deepEqual(unsafe.decode(k1), [200000, 0, 1]);
  const corner = unsafe.encode(262144, 123456, 262144);
  assert.deepEqual(unsafe.decode(corner), [262144, 123456, 262144]);

  // Positive control: compact grid (span = 2^17 = 131072, wide = 131073) stays exact packed number.
  const wideSafe: number = 131072 + 1;
  const compact = loftGridKey(wideSafe);
  const c0 = compact.encode(131072, 131072, 131071);
  const c1 = compact.encode(131072, 131072, 131072);
  assert.equal(typeof c0, "number");
  assert.notEqual(c0, c1);
  assert.deepEqual(compact.decode(c0), [131072, 131072, 131071]);
  assert.deepEqual(compact.decode(c1), [131072, 131072, 131072]);
});
