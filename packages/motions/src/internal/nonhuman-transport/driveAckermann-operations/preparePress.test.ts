import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { preparePress } from "./preparePress";

describe("preparePress", () => {
  // A pedal travelling 30 degrees in full for 4 m/s^2.
  const press = preparePress({ link: "throttle", travel: 30, acceleration: 4, hold: 5 });

  test("presses in proportion to the acceleration up to full travel", () => {
    assert.equal(press(1, false), 7.5);
    assert.equal(press(4, false), 30);
    assert.equal(press(9, false), 30);
  });

  test("rests for an acceleration it does not answer", () => {
    assert.equal(press(-2, false), 0);
  });

  test("holds its stated value while the vehicle stands, or rests without one", () => {
    assert.equal(press(3, true), 5);
    assert.equal(preparePress({ link: "brake", travel: 30, acceleration: 4 })(3, true), 0);
  });
});
