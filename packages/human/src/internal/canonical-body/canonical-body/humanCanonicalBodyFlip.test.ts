import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCanonicalBodyFlip } from "./humanCanonicalBodyFlip";

describe("humanCanonicalBodyFlip", () => {
  test("swaps x and z and keeps y", () => {
    assert.deepEqual(humanCanonicalBodyFlip([0.1, 1.2, -0.3]), [-0.3, 1.2, 0.1]);
  });

  test("is its own inverse", () => {
    assert.deepEqual(humanCanonicalBodyFlip(humanCanonicalBodyFlip([0.1, 1.2, -0.3])), [0.1, 1.2, -0.3]);
  });
});
