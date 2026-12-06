import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { create } from "./create";

describe("create", () => {
  test("defaults omitted components to zero", () => {
    assert.deepStrictEqual(create(), { x: 0, y: 0, z: 0 });
    assert.deepStrictEqual(create(1), { x: 1, y: 0, z: 0 });
    assert.deepStrictEqual(create(1, 2, 3), { x: 1, y: 2, z: 3 });
  });
});
