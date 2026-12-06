import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareOffset } from "./prepareOffset";

describe("prepareOffset", () => {
  const offset = prepareOffset(0, 1);
  test("needs no offset when the sweep already lies in range", () => {
    assert.equal(offset(-0.5, 0.5), 0);
  });
  test("moves the least distance to bring the sweep inside", () => {
    assert.equal(offset(0.5, 1.5), -0.5);
    assert.equal(offset(-2, -0.5), 1);
  });
  test("gives none when the sweep is wider than the range", () => {
    assert.equal(offset(-2, 2), 0);
  });
});
