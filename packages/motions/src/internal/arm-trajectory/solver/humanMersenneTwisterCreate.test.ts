import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_MERSENNE_TWISTER_N } from "./HUMAN_MERSENNE_TWISTER_N";
import { humanMersenneTwisterCreate } from "./humanMersenneTwisterCreate";

/*
 * `init_genrand` of MT19937 (Matsumoto and Nishimura 2002):
 * mt[i] = 1812433253 · (mt[i-1] ^ (mt[i-1] >> 30)) + i, modulo 2^32. The
 * expected words below are that recurrence in exact integer arithmetic.
 */
describe("humanMersenneTwisterCreate", () => {
  test("seeds the reference words of the default seed", () => {
    const { words } = humanMersenneTwisterCreate(5489);
    assert.deepEqual(
      [words[0], words[1], words[2], words[HUMAN_MERSENNE_TWISTER_N - 1]],
      [5489, 1301868182, 2938499221, 79981964],
    );
  });

  test("keeps the recurrence's carry at seed zero", () => {
    const { words } = humanMersenneTwisterCreate(0);
    assert.deepEqual([words[0], words[1], words[2]], [0, 1, 1812433255]);
  });

  test("reduces a seed modulo 2^32", () => {
    assert.deepEqual(humanMersenneTwisterCreate(2 ** 32 + 5489), humanMersenneTwisterCreate(5489));
  });

  test("asks for the first twist before its first output", () => {
    assert.equal(humanMersenneTwisterCreate(5489).index, HUMAN_MERSENNE_TWISTER_N);
  });
});
