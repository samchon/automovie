import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { IHumanMersenneTwisterDrawn } from "./IHumanMersenneTwisterDrawn";
import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { humanMersenneTwisterCreate } from "./humanMersenneTwisterCreate";
import { humanMersenneTwisterNext } from "./humanMersenneTwisterNext";
import { humanMersenneTwisterUniform01 } from "./humanMersenneTwisterUniform01";
import { prepareHumanMersenneTwisterUniformInt } from "./prepareHumanMersenneTwisterUniformInt";

/** 2^32. */
const TWO32: number = 4294967296;

/** The first outputs of a generator. */
function outputs(state: IHumanMersenneTwisterState, count: number): number[] {
  const values: number[] = [];
  for (let k: number = 0; k < count; ++k) {
    const drawn: IHumanMersenneTwisterDrawn = humanMersenneTwisterNext(state);
    values.push(drawn.value);
    state = drawn.state;
  }
  return values;
}

/*
 * MT19937 (Matsumoto and Nishimura 1998) seeded by `init_genrand`. The C++
 * standard fixes its reference: `std::mt19937` at the default seed 5489 first
 * outputs 3499211612 and 581869302, and 4123659995 as its 10000th
 * ([rand.predef]).
 */
describe("humanMersenneTwisterNext", () => {
  test("gives the reference sequence across many regenerations", () => {
    const drawn: number[] = outputs(humanMersenneTwisterCreate(5489), 10000);
    assert.deepEqual([drawn[0], drawn[1], drawn[9999]], [3499211612, 581869302, 4123659995]);
  });

  test("leaves the generator it draws from as it was", () => {
    const state: IHumanMersenneTwisterState = humanMersenneTwisterCreate(5489);
    // Past the first regeneration, so the words are twisted again.
    const deep: number[] = outputs(state, 700);
    assert.deepEqual(outputs(state, 700), deep);
  });

  test("makes a double from the low word, then the high word, over 2^64", () => {
    const [low, high] = outputs(humanMersenneTwisterCreate(5489), 2);
    assert.equal(
      humanMersenneTwisterUniform01(humanMersenneTwisterCreate(5489)).value,
      (low! + high! * TWO32) / (TWO32 * TWO32),
    );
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
});
