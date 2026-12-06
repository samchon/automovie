import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { identity } from "./identity";

describe("identity", () => {
  test("returns the column-major 4 x 4 identity", () => {
    assert.deepEqual(identity(), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  });

  test("returns a fresh array per call", () => {
    const first: number[] = identity();
    first[0] = 9;
    assert.equal(identity()[0], 1);
  });
});
