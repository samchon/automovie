import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { splitContourLeaf64 } from "./splitContourLeaf64";

describe("splitContourLeaf64", () => {
  const leaf = {
    net: [
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
      [3, 0, 0],
    ] as [number, number, number][],
    start: 0,
    end: 2,
    depth: 0,
  };

  test("cuts at the interior phase and partitions each side one level deeper", () => {
    const split = splitContourLeaf64(leaf, 0.5, 0.01);
    // Phase 0.5 of [0, 2] is t = 1/4 on a uniform line from 0 to 3.
    assert.deepEqual(split.point, [0.75, 0, 0]);
    assert.ok(split.before.length >= 1 && split.after.length >= 1);
    assert.equal(split.before[0]!.start, 0);
    assert.equal(split.before.at(-1)!.end, 0.5);
    assert.equal(split.after[0]!.start, 0.5);
    assert.equal(split.after.at(-1)!.end, 2);
    assert.ok([...split.before, ...split.after].every((l) => l.depth >= 1));
  });

  test("refuses a phase on or outside the leaf", () => {
    assert.throws(() => splitContourLeaf64(leaf, 0, 0.01), /strict interior generating phase/);
    assert.throws(() => splitContourLeaf64(leaf, 2, 0.01), /strict interior generating phase/);
  });
});
