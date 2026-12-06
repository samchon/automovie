import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBlendHumanJointClipped } from "./prepareBlendHumanJointClipped";

describe("prepareBlendHumanJointClipped", () => {
  const from: readonly [number, number, number] = [0, 0, 0];
  const to: readonly [number, number, number] = [10, 20, 30];
  const reads: number[] = [];
  const blend = prepareBlendHumanJointClipped(from, to, (ratio: number) => {
    reads.push(ratio);
    return [ratio, ratio, ratio];
  });

  test("returns the end records themselves at and beyond the interval's ends", () => {
    reads.length = 0;
    assert.equal(blend(-0.5), from);
    assert.equal(blend(0), from);
    assert.equal(blend(1), to);
    assert.equal(blend(2), to);
    assert.deepEqual(reads, []);
  });

  test("reads the blend only strictly inside the interval", () => {
    reads.length = 0;
    assert.deepEqual(blend(0.25), [0.25, 0.25, 0.25]);
    assert.deepEqual(reads, [0.25]);
  });
});
