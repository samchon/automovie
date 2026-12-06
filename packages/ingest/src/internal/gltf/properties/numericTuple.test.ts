import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { numericTuple } from "./numericTuple";

describe("numericTuple", (): void => {
  test("copies the omitted fallback and the supplied tuple apart from their sources", (): void => {
    const fallback: number[] = [1, 2, 3];
    const authored: number[] = [-2, 4, 8];
    const absent: number[] = numericTuple(undefined, "scale", fallback);
    const present: number[] = numericTuple(authored, "scale", fallback);
    assert.deepEqual(absent, [1, 2, 3]);
    assert.deepEqual(present, [-2, 4, 8]);
    absent[0] = 5;
    present[0] = 6;
    assert.deepEqual(fallback, [1, 2, 3]);
    assert.deepEqual(authored, [-2, 4, 8]);
  });

  test("requires exactly the fallback's length", (): void => {
    for (const value of [[1, 2], [1, 2, 3, 4], null, { 0: 1, 1: 2, 2: 3, length: 3 }])
      assert.throws(() => numericTuple(value, "scale", [1, 1, 1]), { message: "scale must contain exactly 3 numbers." });
  });

  test("names the first member that is not a number", (): void => {
    assert.throws(() => numericTuple([1, "2", null], "scale", [1, 1, 1]), { message: "scale[1] must be a number." });
  });
});
