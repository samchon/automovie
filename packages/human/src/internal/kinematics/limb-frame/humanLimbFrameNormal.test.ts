import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrameNormal } from "./humanLimbFrameNormal";

describe("humanLimbFrameNormal", () => {
  test("orients the section normal as v cross u", () => {
    assert.deepEqual(
      humanLimbFrameNormal({ origin: [5, 6, 7], u: [1, 0, 0], v: [0, 1, 0] }),
      [0, 0, -1],
    );
    assert.deepEqual(
      humanLimbFrameNormal({ origin: [0, 0, 0], u: [0, 0, 1], v: [1, 0, 0] }),
      [0, -1, 0],
    );
  });
});
