import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeUint8 } from "./readTrueTypeUint8";

describe("readTrueTypeUint8", (): void => {
  test("reads one unsigned byte inside the borrowed span", (): void => {
    const bytes = openTrueTypeBytes(Uint8Array.of(9, 0xff, 0).subarray(1, 2));
    assert.equal(readTrueTypeUint8(bytes, 0, "flag"), 255);
    assert.throws(() => readTrueTypeUint8(bytes, 1, "flag"), {
      message: "TrueType flag at byte 1 with length 1 lies outside the 1 font bytes",
    });
  });
});
