import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blendQuadrupedSwingChord } from "./blendQuadrupedSwingChord";

describe("blendQuadrupedSwingChord", (): void => {
  test("returns the ground path at share zero and the body path at share one", (): void => {
    assert.equal(blendQuadrupedSwingChord(0.75, -1.25, 0), 0.75);
    assert.equal(blendQuadrupedSwingChord(0.75, -1.25, 1), -1.25);
  });

  test("moves linearly between them", (): void => {
    // Dyadic operands keep each blend exact: 0.75 + (-2) * share.
    assert.equal(blendQuadrupedSwingChord(0.75, -1.25, 0.5), -0.25);
    assert.equal(blendQuadrupedSwingChord(0.75, -1.25, 0.25), 0.25);
  });
});
