import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryPolynomialValue } from "./prepareMotionTrajectoryPolynomialValue";

describe("prepareMotionTrajectoryPolynomialValue", (): void => {
  test("vanishes at u = 0 and equals a at u = 1", (): void => {
    for (const read of [
      prepareMotionTrajectoryPolynomialValue(2, 3, 5, 7),
      prepareMotionTrajectoryPolynomialValue(2, 3, 5, 7, 11),
    ]) {
      assert.equal(read(0), 0);
      assert.equal(read(1), 2);
    }
  });

  test("expands the quartic u a + u w b + u^2 w c + u^2 w^2 d", (): void => {
    const read = prepareMotionTrajectoryPolynomialValue(2, 3, 5, 7);
    const u: number = 0.25;
    const w: number = 1 - u;
    const expanded: number = u * 2 + u * w * 3 + u * u * w * 5 + u * u * w * w * 7;
    assert.ok(Math.abs(read(u) - expanded) <= 1e-15);
  });

  test("adds the quintic u^3 w^2 e", (): void => {
    const quartic = prepareMotionTrajectoryPolynomialValue(2, 3, 5, 7);
    const quintic = prepareMotionTrajectoryPolynomialValue(2, 3, 5, 7, 11);
    const u: number = 0.75;
    const w: number = 1 - u;
    assert.ok(Math.abs(quintic(u) - quartic(u) - u ** 3 * w * w * 11) <= 1e-15);
  });
});
