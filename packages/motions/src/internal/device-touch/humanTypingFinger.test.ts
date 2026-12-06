import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTypingFinger } from "./humanTypingFinger";

describe("humanTypingFinger", () => {
  test("strikes each key with its touch-typing finger and names that finger's home", () => {
    // Standard touch typing: the left little finger owns q-a-z, the index
    // fingers own the two inner columns each, the right thumb the space bar.
    assert.deepEqual(humanTypingFinger("q"), { side: "left", digit: "littleTip", home: "a" });
    assert.deepEqual(humanTypingFinger("t"), { side: "left", digit: "indexTip", home: "f" });
    assert.deepEqual(humanTypingFinger("y"), { side: "right", digit: "indexTip", home: "j" });
    assert.deepEqual(humanTypingFinger("o"), { side: "right", digit: "ringTip", home: "l" });
    assert.deepEqual(humanTypingFinger("/"), { side: "right", digit: "littleTip", home: ";" });
    assert.deepEqual(humanTypingFinger(" "), { side: "right", digit: "thumbTip", home: " " });
  });

  test("has no finger for an unmapped key or more than one character", () => {
    assert.equal(humanTypingFinger("Q"), undefined);
    assert.equal(humanTypingFinger("é"), undefined);
    assert.equal(humanTypingFinger("qa"), undefined);
    assert.equal(humanTypingFinger(""), undefined);
  });
});
