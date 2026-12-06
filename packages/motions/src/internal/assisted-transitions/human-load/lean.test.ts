import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { lean } from "./lean";

describe("lean", () => {
  test("leans back by asin of the load's moment over the body's", () => {
    // 20 kg half a metre ahead of a 70 kg body centred 1 m up: 10 / 70 = 1/7.
    assert.equal(
      lean({ mass: 70, height: 1, load: 20, ahead: 0.5 }),
      (-Math.asin(1 / 7) * 180) / Math.PI,
    );
  });

  test("leans forward for a load held behind the centre", () => {
    // 35 kg 1 m behind a 70 kg body centred 1 m up: a ratio of -1/2, 30°.
    const degrees: number | null = lean({
      mass: 70,
      height: 1,
      load: 35,
      ahead: -1,
    });
    assert.ok(degrees !== null && Math.abs(degrees - 30) < 1e-12);
  });

  test("admits a moment equal to the body's at a right angle and refuses a larger one", () => {
    assert.equal(lean({ mass: 70, height: 1, load: 140, ahead: 0.5 }), -90);
    assert.equal(lean({ mass: 70, height: 1, load: 200, ahead: 0.5 }), null);
  });
});
