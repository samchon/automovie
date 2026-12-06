import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planarDeterminant } from "./planarDeterminant";

describe("planarDeterminant", () => {
  test("is a.x b.y - a.y b.x, positive when b turns left of a", () => {
    assert.equal(planarDeterminant({ x: 1, y: 0 }, { x: 0, y: 1 }), 1);
    assert.equal(planarDeterminant({ x: 3, y: 2 }, { x: 1, y: 4 }), 10);
    assert.equal(planarDeterminant({ x: 2, y: 4 }, { x: 1, y: 2 }), 0);
  });
});
