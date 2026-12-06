import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { identity } from "./identity";

describe("identity", () => {
  test("returns a fresh unit real quaternion", () => {
    assert.deepEqual(identity(), { x: 0, y: 0, z: 0, w: 1 });
    assert.notEqual(identity(), identity());
  });
});
