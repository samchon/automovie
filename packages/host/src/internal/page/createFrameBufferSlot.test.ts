import assert from "node:assert/strict";
import { test } from "vitest";

import { createFrameBufferSlot } from "./createFrameBufferSlot";

test("only a whole issued raster returns to the current page", () => {
  for (const size of [8, 16384]) {
    const slot = createFrameBufferSlot();
    const pending = slot.acquire(size);
    slot.release(pending.subarray(1));
    slot.release(new Uint8Array(size));
    const fresh = slot.acquire(size);
    assert.notEqual(fresh.buffer, pending.buffer);
    slot.release(new Uint8Array(fresh.buffer));
    slot.release(pending);
    const next = slot.acquire(size);
    assert.equal(next.buffer, fresh.buffer);
    slot.release(pending);
    assert.notEqual(slot.acquire(size).buffer, pending.buffer);
    slot.clear();
    slot.release(next);
    assert.notEqual(slot.acquire(size).buffer, next.buffer);
  }
});
