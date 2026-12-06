import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeUint32 } from "./readTrueTypeUint32";

describe("readTrueTypeUint32", (): void => {
  test("reads a big-endian unsigned double word inside the borrowed span", (): void => {
    const bytes = openTrueTypeBytes(Uint8Array.of(0xff, 0x41, 0x42, 0x43, 0x44));
    assert.equal(readTrueTypeUint32(bytes, 1, "offset"), 0x41424344);
    assert.equal(readTrueTypeUint32(bytes, 0, "offset"), 0xff414243);
    assert.throws(() => readTrueTypeUint32(bytes, 2, "offset"), {
      message: "TrueType offset at byte 2 with length 4 lies outside the 5 font bytes",
    });
  });
});
