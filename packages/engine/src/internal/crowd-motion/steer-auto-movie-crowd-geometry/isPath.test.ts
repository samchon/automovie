import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { isPath } from "./isPath";

describe("isPath", () => {
  test("tells a waypoint list from a single goal point", () => {
    assert.equal(isPath([{ x: 1, y: 0, z: 0 }]), true);
    assert.equal(isPath([]), true);
    assert.equal(isPath({ x: 1, y: 0, z: 0 }), false);
  });
});
