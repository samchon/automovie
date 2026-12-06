import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionUnitRatio } from "./prepareMotionUnitRatio";

describe("prepareMotionUnitRatio", (): void => {
  test("maps the unit's interval onto 0 to 1 and extends linearly", (): void => {
    const ratio = prepareMotionUnitRatio({ start: 2, end: 6, displacement: { x: 1, y: 0, z: 0 } });
    assert.equal(ratio(2), 0);
    assert.equal(ratio(3), 0.25);
    assert.equal(ratio(6), 1);
    assert.equal(ratio(0), -0.5);
  });

  test("refuses a unit without positive duration when read", (): void => {
    const ratio = prepareMotionUnitRatio({ start: 2, end: 2, displacement: { x: 1, y: 0, z: 0 } });
    assert.throws((): number => ratio(2));
  });
});
