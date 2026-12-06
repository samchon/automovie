import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { BONE_INDEX } from "./BONE_INDEX";

describe("BONE_INDEX", () => {
  test("numbers the 55 bones 0 through 54 without a gap or repeat", () => {
    const indices: number[] = Object.values(BONE_INDEX).sort(
      (a: number, b: number) => a - b,
    );
    assert.deepStrictEqual(
      indices,
      Array.from({ length: 55 }, (_: unknown, index: number) => index),
    );
  });
});
