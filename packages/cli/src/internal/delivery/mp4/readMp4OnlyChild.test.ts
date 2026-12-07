import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4OnlyChild } from "./readMp4OnlyChild";

describe("readMp4OnlyChild", () => {
  // Two empty 8-byte free boxes.
  const bytes: Buffer = Buffer.from("00000008667265650000000866726565", "hex");
  const single: IMp4Box = { type: "moov", start: 0, end: 8 };
  const duplicate: IMp4Box = { ...single, end: 16 };

  test("selects a singleton among its siblings", () => {
    assert.deepEqual(readMp4OnlyChild(bytes, single, "free"), {
      type: "free",
      start: 8,
      end: 8,
    });
  });

  test("distinguishes optional absence from a missing required child", () => {
    assert.equal(readMp4OnlyChild(bytes, single, "mvhd", true), undefined);
    assert.throws(() => readMp4OnlyChild(bytes, single, "mvhd"), /missing mvhd/u);
  });

  test("refuses a repeated child even when it is optional", () => {
    assert.throws(
      () => readMp4OnlyChild(bytes, duplicate, "free", true),
      /repeated free/u,
    );
    assert.throws(() => readMp4OnlyChild(bytes, duplicate, "free"), /repeated free/u);
  });
});
