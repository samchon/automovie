import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { noteHumanArmExcess } from "./noteHumanArmExcess";

describe("noteHumanArmExcess", () => {
  for (const [noted, value, expected] of [
    [-Infinity, -3, -3],
    [-3, 2, 2],
    [2, -5, 2],
    [2, 2, 2],
    [-1, Infinity, Infinity],
  ] as const)
    test(`keeps the larger bound of ${noted} and ${value}`, () => {
      assert.equal(noteHumanArmExcess(noted, value), expected);
    });

  test("gives the same bound in any order of notes", () => {
    const values: number[] = [0.5, -2, 4, 1, -Infinity, 3];
    const forward: number = values.reduce(noteHumanArmExcess, -Infinity);
    const backward: number = [...values].reverse().reduce(noteHumanArmExcess, -Infinity);
    assert.equal(forward, 4);
    assert.equal(backward, 4);
  });
});
