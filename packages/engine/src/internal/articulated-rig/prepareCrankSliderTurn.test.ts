import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCrankSliderTravel } from "./prepareCrankSliderTravel";
import { prepareCrankSliderTurn } from "./prepareCrankSliderTurn";

describe("prepareCrankSliderTurn", () => {
  test("inverts the travel over the half turn, with and without offset", () => {
    for (const offset of [0, 0.5]) {
      const travel = prepareCrankSliderTravel(1, 3, offset);
      const turn = prepareCrankSliderTurn(1, 3, offset);
      for (const t of [0.2, 1, 2, 2.9]) assert.ok(Math.abs(turn(travel(t)) - t) <= 1e-9, `offset ${offset}, turn ${t}`);
    }
  });

  test("refuses a slider value outside the stroke", () => {
    assert.throws((): unknown => prepareCrankSliderTurn(1, 3, 0)(0.5), /outside its stroke/);
    assert.throws((): unknown => prepareCrankSliderTurn(1, 3, 0)(-2.5), /outside its stroke/);
  });
});
