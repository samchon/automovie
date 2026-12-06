import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { selectMotionKnots } from "./selectMotionKnots";

test("retains fixed knots and chooses the earliest tied split", () => {
  const fixed = [4, 4];
  const calls: [number, number][] = [];
  const knots = selectMotionKnots(7, fixed, (from, to) => {
    calls.push([from, to]);
    if (from === 0 && to === 4) return (sample) => sample === 1 || sample === 3 ? 2 : 1;
    if (from === 4) return () => NaN;
    return () => 1;
  });
  assert.deepEqual(knots, [0, 1, 4, 6]);
  assert.deepEqual(fixed, [4, 4]);
  assert.deepEqual(calls.sort(([a], [b]) => a - b), [[0, 4], [1, 4], [4, 6]]);
  assert.deepEqual(selectMotionKnots(1, [], () => assert.fail("measure was unnecessary")), [0]);
});
