import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { walkLongestStep } from "./walkLongestStep";

describe("walkLongestStep", () => {
  test("sums the sines of the 28-degree hip extension limit and 20-degree contact flexion", () => {
    // Hip extension 30 deg minus 2 deg ankle margin = 28 deg; Perry & Burnfield initial contact flexion = 20 deg.
    const expected: number =
      Math.sin((28 * Math.PI) / 180) + Math.sin((20 * Math.PI) / 180);
    assert.ok(nclose(walkLongestStep(), expected, 1e-12));
  });
});
