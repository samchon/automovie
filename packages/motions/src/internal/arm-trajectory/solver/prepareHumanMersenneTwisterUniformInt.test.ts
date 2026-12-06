import { emittingHumanMersenneTwister } from "../../../../../../tooling/test-runner/src/support/motions/armPlanner/emittingHumanMersenneTwister";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanMersenneTwisterDrawn } from "./IHumanMersenneTwisterDrawn";
import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { humanMersenneTwisterCreate } from "./humanMersenneTwisterCreate";
import { humanMersenneTwisterUniform01 } from "./humanMersenneTwisterUniform01";
import { prepareHumanMersenneTwisterUniformInt } from "./prepareHumanMersenneTwisterUniformInt";

describe("prepareHumanMersenneTwisterUniformInt", () => {
  test("floors a real draw on [lower, upper + 1)", () => {
    const unit: IHumanMersenneTwisterDrawn = humanMersenneTwisterUniform01(humanMersenneTwisterCreate(19));
    const drawn: IHumanMersenneTwisterDrawn = prepareHumanMersenneTwisterUniformInt(-2, 3)(
      humanMersenneTwisterCreate(19),
    );
    assert.equal(drawn.value, Math.floor(6 * unit.value - 2));
  });

  test("draws integers within both bounds, reaching each", () => {
    const integer = prepareHumanMersenneTwisterUniformInt(-2, 3);
    let state: IHumanMersenneTwisterState = humanMersenneTwisterCreate(7);
    const seen = new Set<number>();
    for (let k: number = 0; k < 400; ++k) {
      const drawn: IHumanMersenneTwisterDrawn = integer(state);
      assert.ok(Number.isInteger(drawn.value) && drawn.value >= -2 && drawn.value <= 3);
      seen.add(drawn.value);
      state = drawn.state;
    }
    assert.deepEqual([...seen].sort((a, b) => a - b), [-2, -1, 0, 1, 2, 3]);
  });

  test("draws its only value from a single-valued range", () => {
    assert.equal(prepareHumanMersenneTwisterUniformInt(4, 4)(humanMersenneTwisterCreate(1)).value, 4);
  });

  test("keeps the greatest value where the top draw rounds onto the bound above it", () => {
    // 1 · (1 - 2^-53) + 1 rounds to 2, past the range [1, 1].
    const state = emittingHumanMersenneTwister([0xffffffff, 0xffffffff]);
    assert.equal(prepareHumanMersenneTwisterUniformInt(1, 1)(state).value, 1);
  });
});
