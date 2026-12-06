import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanForceExchangeDrawn } from "./prepareHumanForceExchangeDrawn";

describe("prepareHumanForceExchangeDrawn", () => {
  const props = { mass: 70, frequency: 3.1, force: 140 };
  const drawn = prepareHumanForceExchangeDrawn(props);

  test("starts from rest and reads rest before the pull", () => {
    for (const t of [0, -0.5]) assert.deepEqual(drawn(t), { offset: 0, speed: 0, extrapolated: 0 });
  });

  test("solves the inverted pendulum under a constant pull: x'' = F / M + ω² x", () => {
    const h: number = 1e-4;
    for (const t of [0.05, 0.2, 0.6]) {
      const { offset, speed } = drawn(t);
      const velocity: number = (drawn(t + h).offset - drawn(t - h).offset) / (2 * h);
      const acceleration: number = (drawn(t + h).speed - drawn(t - h).speed) / (2 * h);
      assert.ok(Math.abs(velocity - speed) <= 1e-6 * Math.max(1, speed), `${t}`);
      const law: number = props.force / props.mass + props.frequency ** 2 * offset;
      assert.ok(Math.abs(acceleration - law) <= 1e-6 * law, `${t}`);
    }
  });

  test("extrapolates the offset one time constant ahead at the current speed", () => {
    const { offset, speed, extrapolated } = drawn(0.4);
    assert.ok(Math.abs(extrapolated - (offset + speed / props.frequency)) <= 1e-12 * extrapolated);
  });
});
