import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import type { IOrbitAscentBurn } from "./IOrbitAscentBurn";
import { prepareOrbitAscentVerticalBurn } from "./prepareOrbitAscentVerticalBurn";

describe("prepareOrbitAscentVerticalBurn", (): void => {
  const burn: IOrbitAscentBurn = {
    start: 0,
    end: 10,
    separation: 10,
    propellant: 500,
    spent: 500,
    exhaust: 3000,
    // Constant-flow rocket relation: thrust = (propellant / (end - start)) * exhaust = 50 * 3000 = 150000 N.
    thrust: 150000,
  };
  const initial = { distance: 4, height: 10, ahead: 2, up: 5 };
  const read = prepareOrbitAscentVerticalBurn(burn, initial);

  test("integrates Tsiolkovsky's closed-form log branch and preserves horizontal state", (): void => {
    // At t = 5 s, propellant fraction = (500 / 1000) * (5 / 10) = 0.25 > 1 / 32:
    // mass = 750 kg, removed = 250 kg, log = ln(1 + 250 / 750) = ln(4 / 3).
    const at5 = read(5);
    assert.equal(at5.distance, 4);
    assert.equal(at5.ahead, 2);

    const log43: number = Math.log(4 / 3);
    const expectedSpeed: number = 3000 * log43 - STANDARD_GRAVITY * 5;
    const expectedTravel: number = (3000 * (1 - 3 * log43) - (STANDARD_GRAVITY * 5) / 2) * 5;
    assert.ok(Math.abs(at5.up - (5 + expectedSpeed)) <= 1e-11, `up ${at5.up}`);
    assert.ok(Math.abs(at5.height - (10 + 5 * 5 + expectedTravel)) <= 1e-10, `height ${at5.height}`);
  });

  test("matches the closed-form Tsiolkovsky integral across the 1/32 series seam", (): void => {
    // fraction = 1 / 32 occurs at t = (1 / 32) / 0.05 = 0.625 s.
    const below = read(0.625 - 1e-7);
    const above = read(0.625 + 1e-7);
    assert.ok(Math.abs(above.up - below.up) <= 1e-4, `seam speed jump ${above.up - below.up}`);
    assert.ok(Math.abs(above.height - below.height) <= 1e-4, `seam height jump ${above.height - below.height}`);
  });
});
