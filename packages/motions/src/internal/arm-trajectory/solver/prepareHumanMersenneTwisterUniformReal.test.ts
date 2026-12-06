import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanMersenneTwisterDrawn } from "./IHumanMersenneTwisterDrawn";
import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { humanMersenneTwisterCreate } from "./humanMersenneTwisterCreate";
import { humanMersenneTwisterUniform01 } from "./humanMersenneTwisterUniform01";
import { prepareHumanMersenneTwisterUniformReal } from "./prepareHumanMersenneTwisterUniformReal";

describe("prepareHumanMersenneTwisterUniformReal", () => {
  test("scales a unit draw onto the interval, as OMPL's uniformReal does", () => {
    const unit: IHumanMersenneTwisterDrawn = humanMersenneTwisterUniform01(humanMersenneTwisterCreate(11));
    const drawn: IHumanMersenneTwisterDrawn = prepareHumanMersenneTwisterUniformReal(-0.5, 1.5)(
      humanMersenneTwisterCreate(11),
    );
    assert.equal(drawn.value, 2 * unit.value - 0.5);
    assert.deepEqual(drawn.state, unit.state);
  });

  test("keeps every draw on [lower, upper)", () => {
    const real = prepareHumanMersenneTwisterUniformReal(-3, 2);
    let state: IHumanMersenneTwisterState = humanMersenneTwisterCreate(3);
    for (let k: number = 0; k < 1000; ++k) {
      const drawn: IHumanMersenneTwisterDrawn = real(state);
      assert.ok(drawn.value >= -3 && drawn.value < 2);
      state = drawn.state;
    }
  });
});
