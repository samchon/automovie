import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { divideLeafRanges } from "./divideLeafRanges";
import { prepareCubic } from "./prepareCubic";

describe("divideLeafRanges", () => {
  test("keeps a straight evenly run segment as one leaf", () => {
    const ranges = divideLeafRanges(prepareCubic({ x: [0, 3, 0, 0], y: [0, 4, 0, 0], z: [0, 0, 0, 0] }), 2, 0, 1);
    assert.equal(ranges.length, 1);
    assert.equal(ranges[0]!.segment, 2);
    assert.ok(Math.abs(ranges[0]!.length - 5) < 1e-14);
  });

  test("tiles a curved segment's range in order, leaves summing to its length", () => {
    const cubic = prepareCubic({ x: [0, 0.01, 0, 10], y: [0, 2, -1, 0], z: [0, 0, 0, 0] });
    const ranges = divideLeafRanges(cubic, 0, 0, 1);
    assert.ok(ranges.length > 2);
    assert.equal(ranges[0]!.low, 0);
    assert.equal(ranges.at(-1)!.high, 1);
    for (let i = 1; i < ranges.length; ++i) assert.equal(ranges[i]!.low, ranges[i - 1]!.high);
    const total: number = ranges.reduce((sum, range) => sum + range.length, 0);
    // A thousand-span composite of the same rule as the reference length.
    let reference: number = 0;
    for (let k = 0; k < 1000; ++k) reference += cubic.length(k / 1000, (k + 1) / 1000);
    assert.ok(Math.abs(total - reference) < 1e-6);
  });
});
