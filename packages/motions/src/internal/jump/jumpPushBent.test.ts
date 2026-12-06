import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { jumpPushBent } from "./jumpPushBent";

test("adds the gap to the elbow's flexion alone", () => {
  assert.deepEqual(jumpPushBent([30, 4, -6], 12), [42, 4, -6]);
  assert.deepEqual(jumpPushBent([30, 4, -6], -5), [25, 4, -6]);
});

test("keeps the same angles when the elbow meets the rule", () => {
  const lower: readonly [number, number, number] = [30, 4, -6];
  assert.strictEqual(jumpPushBent(lower, 0), lower);
});
