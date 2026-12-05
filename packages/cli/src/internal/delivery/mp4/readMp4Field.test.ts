import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4Field } from "./readMp4Field";

describe("readMp4Field", () => {
  test("reads fields that end at the box boundary and refuses one extra byte", () => {
    const box: IMp4Box = { type: "mdhd", start: 20, end: 29 };
    assert.equal(readMp4Field(box, 0, 9), 20);
    assert.equal(readMp4Field(box, 5, 4), 25);
    assert.throws(() => readMp4Field(box, 5, 5), /mdhd box is short/u);
    assert.throws(() => readMp4Field(box, 9, 1), /mdhd box is short/u);
  });
});
