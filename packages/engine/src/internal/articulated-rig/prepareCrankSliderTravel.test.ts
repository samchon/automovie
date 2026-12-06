import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCrankSliderTravel } from "./prepareCrankSliderTravel";

describe("prepareCrankSliderTravel", () => {
  test("is 0 at the far dead centre and -2r at the near one without offset", () => {
    const travel = prepareCrankSliderTravel(1, 3, 0);
    assert.ok(Math.abs(travel(0)) <= 1e-15);
    assert.ok(Math.abs(travel(Math.PI) + 2) <= 1e-12);
  });

  test("places the slider by r cos t + sqrt(l² - r² sin² t) - (l + r) on a centred line", () => {
    const travel = prepareCrankSliderTravel(1, 3, 0);
    const t: number = Math.PI / 3;
    assert.ok(Math.abs(travel(t) - (Math.cos(t) + Math.sqrt(9 - Math.sin(t) ** 2) - 4)) <= 1e-12);
  });

  test("measures the turn from the offset line's far dead centre", () => {
    assert.ok(Math.abs(prepareCrankSliderTravel(1, 3, 0.5)(0)) <= 1e-12);
  });
});
