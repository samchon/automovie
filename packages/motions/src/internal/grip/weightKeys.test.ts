import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { weightKeys } from "./weightKeys";

test("keys every point as a stop and steps where a point does not advance", () => {
  assert.deepEqual(weightKeys([{ time: 0, value: 0 }, { time: 0.5, value: 1 }]), [
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 0.5, value: 1 },
  ]);
  // A point at the previous time replaces it: a rise of no length is a step.
  assert.deepEqual(weightKeys([{ time: 0, value: 0 }, { time: 0.5, value: 1 }, { time: 0.5, value: 0 }]), [
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 0.5, value: 0 },
  ]);
  // A point before the previous one also replaces it, keeping times increasing.
  const keys = weightKeys([{ time: 0, value: 0 }, { time: 1, value: 1 }, { time: 0.8, value: 0.5 }]);
  assert.deepEqual(keys.map(({ time }) => time), [0, 0.8]);
  assert.deepEqual(weightKeys([]), []);
});
