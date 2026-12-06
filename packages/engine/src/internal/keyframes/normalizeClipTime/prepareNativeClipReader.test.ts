import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareNativeClipReader } from "./prepareNativeClipReader";

describe("prepareNativeClipReader", () => {
  test("reads a repeat loop at unit rate with the seam on the chosen side", () => {
    const after = prepareNativeClipReader(2, "repeat", "after");
    const before = prepareNativeClipReader(2, "repeat", "before");
    assert.equal(after(3).time, 1);
    assert.equal(after(3).rate, 1);
    // At the seam, the side after starts the next leg and the side before ends this one.
    assert.equal(after(2).time, 0);
    assert.equal(before(2).time, 2);
  });

  test("reverses the rate on a mirror loop's backward leg", () => {
    const read = prepareNativeClipReader(2, "mirror", "after");
    assert.equal(read(3).time, 1);
    assert.equal(read(3).rate, -1);
  });

  test("refuses a loop over an unbounded clip", () => {
    assert.throws(() => prepareNativeClipReader(Infinity, "mirror", "after"), {
      message: "Use a positive source leg with distinct projected seams.",
    });
  });
});
