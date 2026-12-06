import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePointAlong } from "./preparePointAlong";

describe("preparePointAlong", () => {
  test("reads a + s b for any step", () => {
    const along = preparePointAlong({ x: 1, y: 2 }, { x: 3, y: -1 });
    assert.deepEqual(along(0), { x: 1, y: 2 });
    assert.deepEqual(along(2), { x: 7, y: 0 });
    assert.deepEqual(along(-1), { x: -2, y: 3 });
  });
});
