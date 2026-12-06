import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareInertialDecay } from "./prepareInertialDecay";

describe("prepareInertialDecay", () => {
  test("fits s^4 (b + c s) to the offset and velocity at s = end", () => {
    // b = (5x + vT) / T^4 and c = -(4x + vT) / T^5 with x = 1, v = 2, T = 2.
    const { end, b, c } = prepareInertialDecay(1, 2, 2, false);
    assert.deepEqual({ end, b, c }, { end: 2, b: 9 / 16, c: -1 / 4 });
    assert.equal(end ** 4 * (b + c * end), 1);
    // d/dt = -(4 s^3 b + 5 s^4 c) at s = T is the velocity.
    assert.equal(-(4 * end ** 3 * b + 5 * end ** 4 * c), 2);
  });

  test("shortens a decay whose velocity already heads home so it does not overshoot", () => {
    // end = min(T, -5x / v) = 1/2; then b = 0 and c = 1 / end^5.
    assert.deepEqual(prepareInertialDecay(1, -10, 2, false), { end: 0.5, b: 0, c: 32 });
    assert.equal(prepareInertialDecay(1, -10, 2, true).end, 2);
  });

  test("refuses a duration that is not positive", () => {
    assert.throws(() => prepareInertialDecay(1, 0, 0, false), {
      message: "Inertialization needs a positive duration",
    });
  });
});
