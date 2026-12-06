import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanSignatureTimes } from "./prepareHumanSignatureTimes";

test("prepareHumanSignatureTimes includes both ends at a rate that divides the window", () => {
  assert.deepEqual(prepareHumanSignatureTimes(1, 2, 4), [1, 1.25, 1.5, 1.75, 2]);
  assert.deepEqual(prepareHumanSignatureTimes(0, 0.1, 60).length, 7);
});

test("prepareHumanSignatureTimes places each instant from its index, so divisible rates share instants bit for bit", () => {
  const coarse: number[] = prepareHumanSignatureTimes(0.3, 1.3, 30);
  const fine: number[] = prepareHumanSignatureTimes(0.3, 1.3, 120);
  for (const [k, t] of coarse.entries()) assert.equal(fine[4 * k], t);
});

test("prepareHumanSignatureTimes returns nothing for an end before the start", () => {
  assert.deepEqual(prepareHumanSignatureTimes(1, 0.5), []);
});
