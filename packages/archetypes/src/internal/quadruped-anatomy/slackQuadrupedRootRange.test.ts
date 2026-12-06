import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import { slackQuadrupedRootRange } from "./slackQuadrupedRootRange";

const BASE: IQuadrupedRootRangeConstraint = {
  attachment: { x: 0, y: 1, z: 0 },
  goal: { x: 0, y: 0, z: 0 },
  reach: { minimum: 0.1, maximum: 0.8 },
};

describe("slackQuadrupedRootRange", (): void => {
  test("keeps a bearing hoof's cap exactly", (): void => {
    assert.equal(slackQuadrupedRootRange(0.25, BASE), 0.25);
    assert.equal(slackQuadrupedRootRange(0.25, { ...BASE, load: 1 }), 0.25);
  });

  test("raises the cap by the unloaded share of the reach", (): void => {
    assert.equal(slackQuadrupedRootRange(0.25, { ...BASE, load: 0.75 }), 0.25 + 0.25 * 0.8);
    assert.equal(slackQuadrupedRootRange(0.25, { ...BASE, load: 0 }), 0.25 + 0.8);
  });

  test("keeps an unreachable cap unreachable", (): void => {
    assert.equal(slackQuadrupedRootRange(-Infinity, { ...BASE, load: 0 }), -Infinity);
  });
});
