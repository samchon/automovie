import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { sliceTrueTypeBytes } from "./sliceTrueTypeBytes";

describe("sliceTrueTypeBytes", (): void => {
  test("borrows a declared child extent whose offsets restart at zero under its own name", (): void => {
    const font = openTrueTypeBytes(Uint8Array.of(9, 0x41, 0x42, 8));
    const child = sliceTrueTypeBytes(font, 1, 2, '"name" table');
    assert.deepEqual([...child.bytes], [0x41, 0x42]);
    assert.equal(child.bytes.buffer, font.bytes.buffer);
    assert.equal(child.view.getUint8(0), 0x41);
    assert.equal(child.name, '"name" table');
  });

  test("refuses an extent that leaves its parent", (): void => {
    const font = openTrueTypeBytes(new Uint8Array(4));
    assert.throws(() => sliceTrueTypeBytes(font, 3, 2, "kern subtable"), {
      message: "TrueType kern subtable at byte 3 with length 2 lies outside the 4 font bytes",
    });
  });
});
