import { emittingHumanMersenneTwister } from "../../../../../../tooling/test-runner/src/support/motions/armPlanner/emittingHumanMersenneTwister";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanMersenneTwisterDrawn } from "./IHumanMersenneTwisterDrawn";
import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { humanMersenneTwisterCreate } from "./humanMersenneTwisterCreate";
import { humanMersenneTwisterNext } from "./humanMersenneTwisterNext";
import { humanMersenneTwisterUniform01 } from "./humanMersenneTwisterUniform01";

/** 2^32. */
const TWO32: number = 4294967296;

describe("humanMersenneTwisterUniform01", () => {
  test("makes a double from the low word, then the high word, over 2^64", () => {
    const first: IHumanMersenneTwisterDrawn = humanMersenneTwisterNext(humanMersenneTwisterCreate(5489));
    const second: IHumanMersenneTwisterDrawn = humanMersenneTwisterNext(first.state);
    const drawn: IHumanMersenneTwisterDrawn = humanMersenneTwisterUniform01(humanMersenneTwisterCreate(5489));
    assert.equal(drawn.value, (first.value + second.value * TWO32) / (TWO32 * TWO32));
    assert.deepEqual(drawn.state, second.state);
  });

  test("draws zero from two zero outputs", () => {
    assert.equal(humanMersenneTwisterUniform01(emittingHumanMersenneTwister([0, 0])).value, 0);
  });

  test("keeps below one where the largest outputs round the quotient to one", () => {
    const state: IHumanMersenneTwisterState = emittingHumanMersenneTwister([0xffffffff, 0xffffffff]);
    assert.equal(humanMersenneTwisterNext(state).value, 0xffffffff);
    assert.equal(humanMersenneTwisterUniform01(state).value, 1 - Number.EPSILON / 2);
  });
});
