import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4Children } from "./readMp4Children";

describe("readMp4Children", () => {
  test("reports absolute child payload positions in wire order", () => {
    // 4 leading bytes, a 12-byte free box and a 10-byte mdat box.
    const bytes: Buffer = Buffer.from(
      "aabbccdd0000000c66726565010203040000000a6d646174aabb",
      "hex",
    );
    const expected: IMp4Box[] = [
      { type: "free", start: 12, end: 16 },
      { type: "mdat", start: 24, end: 26 },
    ];
    assert.deepEqual(readMp4Children(bytes, 4, 26), expected);
    assert.deepEqual(readMp4Children(bytes, 4, 4), []);
  });

  test("refuses a child that overruns the payload range", () => {
    const bytes: Buffer = Buffer.from(
      "aabbccdd0000000c66726565010203040000000a6d646174aabb",
      "hex",
    );
    assert.throws(() => readMp4Children(bytes, 4, 25), /mdat box overruns/u);
  });
});
