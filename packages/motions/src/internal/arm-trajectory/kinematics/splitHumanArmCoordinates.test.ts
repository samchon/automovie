import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { splitHumanArmCoordinates } from "./splitHumanArmCoordinates";

describe("splitHumanArmCoordinates", () => {
  test("cuts a stacked vector into one nine-coordinate arm each", () => {
    const q: number[] = Array.from({ length: 18 }, (_: unknown, i: number): number => i);
    assert.deepStrictEqual(splitHumanArmCoordinates(q), [q.slice(0, 9), q.slice(9)]);
  });

  test("keeps a short tail as its own last piece and an empty vector empty", () => {
    assert.deepStrictEqual(splitHumanArmCoordinates([1, 2]), [[1, 2]]);
    assert.deepStrictEqual(splitHumanArmCoordinates([]), []);
  });
});
