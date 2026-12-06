import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { motionKeyBox } from "./motionKeyBox";

describe("motionKeyBox", () => {
  test("maps the x, y and z hull ranges to frozen corners", () => {
    const box = motionKeyBox([
      { range: { low: -1, high: 2 }, controls: [] },
      { range: { low: -0, high: 0 }, controls: [] },
      { range: { low: 3, high: 5 }, controls: [] },
    ]);
    assert.deepEqual(box, { low: { x: -1, y: -0, z: 3 }, high: { x: 2, y: 0, z: 5 } });
    assert.ok(Object.is(box.low.y, -0));
    assert.ok(Object.isFrozen(box) && Object.isFrozen(box.low) && Object.isFrozen(box.high));
  });
});
