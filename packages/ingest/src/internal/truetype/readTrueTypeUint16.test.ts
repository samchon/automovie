import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";

describe("readTrueTypeUint16", (): void => {
  test("reads a big-endian unsigned word inside the borrowed span", (): void => {
    const bytes = openTrueTypeBytes(Uint8Array.of(9, 0xff, 0xfe, 0x01).subarray(1));
    assert.equal(readTrueTypeUint16(bytes, 0, "count"), 0xfffe);
    assert.equal(readTrueTypeUint16(bytes, 1, "count"), 0xfe01);
    assert.throws(() => readTrueTypeUint16(bytes, 2, "count"), {
      message: "TrueType count at byte 2 with length 2 lies outside the 3 font bytes",
    });
  });
});
