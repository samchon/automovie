import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareNearestAngleAlias } from "./prepareNearestAngleAlias";

describe("prepareNearestAngleAlias", () => {
  test("keeps an angle inside the range", () => {
    assert.equal(prepareNearestAngleAlias({ min: -90, max: 90 })(45), 45);
  });

  test("moves an angle onto its alias inside the range", () => {
    assert.equal(prepareNearestAngleAlias({ min: -90, max: 90 })(400), 40);
    assert.equal(prepareNearestAngleAlias({ min: -90, max: 90 })(-300), 60);
  });

  test("takes the inside alias nearest to the angle", () => {
    // -320 and 40 both lie in [-360, 360]; 40 needs one turn, -320 two.
    assert.equal(prepareNearestAngleAlias({ min: -360, max: 360 })(400), 40);
    assert.equal(prepareNearestAngleAlias({ min: -360, max: 360 })(-400), -40);
  });

  test("takes the nearer outside alias when none is inside", () => {
    // [10, 20]: -150 misses by 160 below, 210 by 190 above.
    assert.equal(prepareNearestAngleAlias({ min: 10, max: 20 })(210), -150);
    // 30 misses by 10 above, -330 by 340 below.
    assert.equal(prepareNearestAngleAlias({ min: 10, max: 20 })(30), 30);
  });

  test("reads a null range as the single angle zero", () => {
    const alias = prepareNearestAngleAlias(null);
    assert.equal(alias(0), 0);
    assert.equal(alias(370), 10);
  });

  test("breaks a tie toward the alias below", () => {
    // 180 and -180 both miss zero by 180.
    assert.equal(prepareNearestAngleAlias(null)(180), -180);
  });
});
