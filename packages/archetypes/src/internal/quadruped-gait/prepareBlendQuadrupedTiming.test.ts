import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBlendQuadrupedTiming } from "./prepareBlendQuadrupedTiming";

describe("prepareBlendQuadrupedTiming", (): void => {
  test("reads the first row at share zero, the second at one and the line between", (): void => {
    const blend: (share: number) => number = prepareBlendQuadrupedTiming(0.5, 1.5);
    assert.equal(blend(0), 0.5);
    assert.equal(blend(1), 1.5);
    assert.equal(blend(0.25), 0.75);
  });

  test("holds a constant column constant", (): void => {
    const blend: (share: number) => number = prepareBlendQuadrupedTiming(0.3, 0.3);
    for (const share of [0, 0.37, 1]) assert.equal(blend(share), 0.3);
  });
});
