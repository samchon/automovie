import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionKeyClock } from "./prepareMotionKeyClock";

const prepare = (times: number[]) => prepareMotionKeyClock(times, (i) => "time." + i, "length", true);

describe("prepareMotionKeyClock", () => {
  test("owns its seconds and resolves held, key, and interior reads in any order", () => {
    const seconds = [2, 4, 8];
    const clock = prepare(seconds);
    assert(clock.success);
    seconds[1] = 6;
    assert.deepEqual(clock.value.times, [2, 4, 8]);
    assert.deepEqual(clock.value.locate(6), { type: "inside", segment: 1, share: 0.5 });
    assert.deepEqual(clock.value.locate(1), { type: "hold", key: 0 });
    assert.deepEqual(clock.value.locate(4), { type: "key", key: 1 });
    assert.deepEqual(clock.value.locate(8), { type: "key", key: 2 });
    assert.deepEqual(clock.value.locate(9), { type: "hold", key: 2 });
    assert.deepEqual(clock.value.locate(2.5), { type: "inside", segment: 0, share: 0.25 });
  });

  test("computes a half share for overflowing and subnormal key differences", () => {
    for (const [from, to, at] of [
      [-Number.MAX_VALUE, Number.MAX_VALUE, 0],
      [0, Number.MIN_VALUE * 4, Number.MIN_VALUE * 2],
    ]) {
      const clock = prepare([from!, to!]);
      assert(clock.success);
      const found = clock.value.locate(at!);
      assert(found.type === "inside");
      assert.equal(found.segment, 0);
      assert(Math.abs(found.share - 0.5) <= Number.EPSILON);
    }
  });

  test("reports the position of absent and duplicate keys", () => {
    for (const [times, axis, value] of [
      [[], "length", 0],
      [[1, 1], "time.1", 1],
    ] satisfies [number[], string, number][]) {
      const refusal = prepare(times);
      assert.equal(refusal.success, false);
      if (refusal.success) assert.fail("unexpected admission");
      assert.deepEqual([refusal.type, refusal.axis, refusal.value], ["times", axis, value]);
    }
  });
});
