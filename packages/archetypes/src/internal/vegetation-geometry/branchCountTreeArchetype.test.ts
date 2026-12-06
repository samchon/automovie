import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { branchCountTreeArchetype } from "./branchCountTreeArchetype";

test("admits a whole count from 0 to 6, and none when absent", (): void => {
  assert.equal(branchCountTreeArchetype(undefined), 0);
  for (const count of [0, 1, 6]) assert.equal(branchCountTreeArchetype(count), count);
});

test("refuses a count outside 0 to 6 or not whole, naming it", (): void => {
  for (const count of [-1, 7, 2.5, Number.NaN, Infinity])
    assert.throws(() => branchCountTreeArchetype(count), {
      name: "RangeError",
      message: `tree branches must be a whole number from 0 to 6, but was ${count}`,
    });
});
