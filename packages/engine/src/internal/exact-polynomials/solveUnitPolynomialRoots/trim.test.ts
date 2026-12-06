import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { trim } from "./trim";

describe("trim", () => {
  test("drops trailing zeros in place", () => {
    const values: bigint[] = [1n, 0n, 2n, 0n, 0n];
    assert.equal(trim(values), values);
    assert.deepEqual(values, [1n, 0n, 2n]);
  });

  test("empties the zero polynomial", () => {
    assert.deepEqual(trim([0n, 0n]), []);
  });
});
