import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4Children } from "./readMp4Children";
import { readMp4Field } from "./readMp4Field";
import { readMp4OnlyChild } from "./readMp4OnlyChild";

describe("MP4 box contents", () => {
  test("reads fields that end at the box boundary and refuses one extra byte", () => {
    const box: IMp4Box = { type: "mdhd", start: 20, end: 29 };
    assert.equal(readMp4Field(box, 5, 4), 25);
    assert.throws(() => readMp4Field(box, 5, 5), /mdhd box is short/u);
  });

  test("reports absolute child payload positions in wire order", () => {
    const bytes: Buffer = Buffer.from(
      "aabbccdd0000000c66726565010203040000000a6d646174aabb",
      "hex",
    );
    const expected: IMp4Box[] = [
      { type: "free", start: 12, end: 16 },
      { type: "mdat", start: 24, end: 26 },
    ];
    assert.deepEqual(readMp4Children(bytes, 4, 26), expected);
    assert.throws(() => readMp4Children(bytes, 4, 25), /mdat box overruns/u);
  });

  test("selects a singleton and distinguishes optional absence from duplicates", () => {
    const bytes: Buffer = Buffer.from(
      "00000008667265650000000866726565",
      "hex",
    );
    const single: IMp4Box = { type: "moov", start: 0, end: 8 };
    const duplicate: IMp4Box = { ...single, end: 16 };
    assert.deepEqual(readMp4OnlyChild(bytes, single, "free"), {
      type: "free",
      start: 8,
      end: 8,
    });
    assert.equal(readMp4OnlyChild(bytes, single, "mvhd", true), undefined);
    assert.throws(
      () => readMp4OnlyChild(bytes, single, "mvhd"),
      /missing mvhd/u,
    );
    assert.throws(
      () => readMp4OnlyChild(bytes, duplicate, "free", true),
      /repeated free/u,
    );
  });
});
