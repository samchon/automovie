import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test, vi } from "vitest";

import type { IPreparedValue } from "./IPreparedValue";
import { readPreparedValue } from "./readPreparedValue";
import { writePreparedValue } from "./writePreparedValue";

const VALUE: IPreparedValue = {
  address: "prepared-value:ä",
  lines: ["first \u2028 line", ""],
  payload: Uint8Array.from({ length: 5000 }, (_, place: number): number => place % 251),
};

test("a prepared value comes back equal, and its payload is copied once and lent", (): void => {
  const copies = vi.spyOn(Uint8Array.prototype, "set");
  let bytes: Uint8Array;
  try {
    bytes = writePreparedValue(VALUE);
    assert.equal(copies.mock.calls.filter(([source]): boolean => source.length >= VALUE.payload.length).length, 1);
  } finally {
    copies.mockRestore();
  }
  // Read from the middle of a larger buffer, as a file's bytes can lie.
  const file: Uint8Array = new Uint8Array(bytes.length + 7);
  file.set(bytes, 7);
  const read: IPreparedValue | null = readPreparedValue(file.subarray(7), VALUE.address);
  assert.ok(read);
  assert.deepEqual(
    { ...read, payload: new Uint8Array(read.payload) },
    { ...VALUE, payload: new Uint8Array(VALUE.payload) },
  );
  assert.equal(read.payload.buffer, file.buffer);
});

test("a prepared value of another address, another form or damaged bytes is none", (): void => {
  const bytes: Uint8Array = writePreparedValue(VALUE);
  assert.equal(readPreparedValue(bytes, "prepared-value:a"), null);
  for (const place of [0, 32, 36, bytes.length - 1]) {
    const damaged: Uint8Array = new Uint8Array(bytes);
    damaged[place] = damaged[place]! ^ 1;
    assert.equal(readPreparedValue(damaged, VALUE.address), null);
  }
  for (const length of [0, 35, bytes.length - 1])
    assert.equal(readPreparedValue(bytes.subarray(0, length), VALUE.address), null);
  // Bytes that agree with their digest, but have no head of ours.
  for (const rest of [
    Buffer.from([0xff, 0x0f, 0x6f, 0x22, 0x07]),
    Buffer.from([0, 0, 0, 2, 0x7b, 0x5b]),
    Buffer.from([0, 0, 0, 2, 0x7b, 0x7d]),
  ])
    assert.equal(
      readPreparedValue(
        Buffer.concat([createHash("sha256").update(rest).digest(), rest]),
        VALUE.address,
      ),
      null,
    );
});
