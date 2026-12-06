import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareLerp } from "./prepareLerp";

describe("prepareLerp", () => {
  test("reads from + (to − from)·ratio, exact at both ends", () => {
    const lerp = prepareLerp({ x: 0, y: 2, z: -1 }, { x: 4, y: 2, z: 3 });
    assert.deepStrictEqual(lerp(0), { x: 0, y: 2, z: -1 });
    assert.deepStrictEqual(lerp(1), { x: 4, y: 2, z: 3 });
    assert.deepStrictEqual(lerp(0.25), { x: 1, y: 2, z: 0 });
    assert.deepStrictEqual(lerp(1.5), { x: 6, y: 2, z: 5 });
  });
});
