import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeInt16 } from "./readTrueTypeInt16";

describe("readTrueTypeInt16", (): void => {
  test("reads a big-endian two's-complement word inside the borrowed span", (): void => {
    const bytes = openTrueTypeBytes(Uint8Array.of(0xff, 0xfe, 0x80, 0x00));
    assert.equal(readTrueTypeInt16(bytes, 0, "ascender"), -2);
    assert.equal(readTrueTypeInt16(bytes, 2, "ascender"), -32768);
    assert.throws(() => readTrueTypeInt16(bytes, 3, "ascender"), {
      message: "TrueType ascender at byte 3 with length 2 lies outside the 4 font bytes",
    });
  });
});
