import assert from "node:assert/strict";
import { test } from "vitest";

import { readMp4Range } from "./readMp4Range";

test("short positional reads resume at the next byte and stop at EOF", async () => {
  for (const available of [0, 4, 5]) {
    const buffer = Buffer.alloc(6, 255);
    const offsets: number[] = [];
    const filled = await readMp4Range({
      async read(out, offset, length, position) {
        offsets.push(position);
        const bytesRead = Math.min(2, length, available - offset);
        for (let i = 0; i < bytesRead; ++i) out[offset + i] = position + i;
        return { bytesRead };
      },
    }, buffer, 5, 7);
    assert.equal(filled, available);
    assert.deepEqual(offsets, available ? [7, 9, 11] : [7]);
    assert.deepEqual([...buffer.subarray(0, filled)], [7, 8, 9, 10, 11].slice(0, available));
    assert.equal(buffer[filled], 255);
  }
});
