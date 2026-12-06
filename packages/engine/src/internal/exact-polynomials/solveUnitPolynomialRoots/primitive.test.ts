import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { primitive } from "./primitive";

describe("primitive", () => {
  test("divides by the positive content", () => {
    assert.deepEqual(primitive([2n, 4n, -6n]), [1n, 2n, -3n]);
    assert.deepEqual(primitive([-2n, -4n]), [-1n, -2n]);
  });

  test("returns the input itself when the content is one", () => {
    const polynomial: bigint[] = [3n, 5n];
    assert.equal(primitive(polynomial), polynomial);
  });
});
