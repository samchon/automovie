import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { openTrueTypeBytes } from "./openTrueTypeBytes";

describe("openTrueTypeBytes", (): void => {
  test("borrows a subarray with a view over exactly its own bytes", (): void => {
    const all: Uint8Array = Uint8Array.of(9, 1, 2, 8);
    const opened = openTrueTypeBytes(all.subarray(1, 3), "head");
    assert.equal(opened.bytes.buffer, all.buffer);
    assert.equal(opened.view.byteLength, 2);
    assert.equal(opened.view.getUint8(0), 1);
    assert.equal(opened.name, "head");
    all[1] = 7;
    assert.equal(opened.view.getUint8(0), 7);
  });

  test("names whole-font bytes by default", (): void => {
    assert.equal(openTrueTypeBytes(new Uint8Array()).name, "font");
  });
});
