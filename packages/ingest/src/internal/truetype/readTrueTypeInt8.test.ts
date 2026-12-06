import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeInt8 } from "./readTrueTypeInt8";

describe("readTrueTypeInt8", (): void => {
  test("reads one two's-complement byte inside the borrowed span", (): void => {
    const bytes = openTrueTypeBytes(Uint8Array.of(0xfe, 0x7f, 0x80));
    assert.equal(readTrueTypeInt8(bytes, 0, "delta"), -2);
    assert.equal(readTrueTypeInt8(bytes, 1, "delta"), 127);
    assert.equal(readTrueTypeInt8(bytes, 2, "delta"), -128);
    assert.throws(() => readTrueTypeInt8(bytes, 3, "delta"), {
      message: "TrueType delta at byte 3 with length 1 lies outside the 3 font bytes",
    });
  });
});
