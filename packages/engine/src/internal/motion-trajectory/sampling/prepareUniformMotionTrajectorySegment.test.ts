import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareUniformMotionTrajectorySegment } from "./prepareUniformMotionTrajectorySegment";

/** The binary search's answer: the largest interior knot at or before t. */
function bisected(times: readonly number[], t: number): number {
  let index: number = 0;
  for (let k: number = 1; k <= times.length - 2; ++k) if (times[k]! <= t) index = k;
  return index;
}

/** Counts each knot read. */
function counted(times: number[]): { times: number[]; reads: () => number } {
  let reads: number = 0;
  return {
    times: new Proxy(times, {
      get(target: number[], key: string | symbol, receiver: unknown) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    }),
    reads: (): number => reads,
  };
}

describe("prepareUniformMotionTrajectorySegment", () => {
  // A grid of step 0.1 from 0.3, built as the integrator builds it, with an
  // early last knot at 1.25.
  const h: number = 0.1;
  const times: number[] = [
    ...Array.from({ length: 10 }, (_: unknown, k: number): number => 0.3 + k * h),
    1.25,
  ];
  const locate = prepareUniformMotionTrajectorySegment(0.3, h, times);

  test("takes the following interval at an exact knot", () => {
    for (const [k, time] of times.entries())
      assert.equal(locate(time), Math.min(k, times.length - 2));
  });

  test("agrees with the binary search on and between rounded knots", () => {
    for (let i: number = -20; i <= 140; ++i) {
      const t: number = i / 100;
      assert.equal(locate(t), bisected(times, t));
      for (const t2 of [t - Number.EPSILON, t + Number.EPSILON])
        assert.equal(locate(t2), bisected(times, t2));
    }
  });

  test("clamps outside the grid and reads NaN as the first interval", () => {
    assert.equal(locate(-Infinity), 0);
    assert.equal(locate(0), 0);
    assert.equal(locate(1.25), 9);
    assert.equal(locate(Infinity), 9);
    assert.equal(locate(Number.NaN), 0);
  });

  test("compares a bounded number of knots whatever their count", () => {
    const many = counted(
      Array.from({ length: 4097 }, (_: unknown, k: number): number => k / 60),
    );
    const read = prepareUniformMotionTrajectorySegment(0, 1 / 60, many.times);
    for (const t of [0.017, 33.3, 68.2, 0.5, 12.25]) read(t);
    // Two comparisons per read, and one more where (t - start) / h rounds
    // past a knot; a binary search over 4,095 intervals compares twelve
    // knots per read, 60 for these five.
    assert.equal(many.reads(), 11);
  });
});
