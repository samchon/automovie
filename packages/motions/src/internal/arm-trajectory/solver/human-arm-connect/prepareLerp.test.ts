import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareLerp } from "./prepareLerp";

describe("prepareLerp", () => {
  test("meets its ends exactly and is linear between them", () => {
    const lerp = prepareLerp([0, 10, -4], [2, 20, 4]);
    assert.deepStrictEqual([lerp(0), lerp(1), lerp(0.25)], [[0, 10, -4], [2, 20, 4], [0.5, 12.5, -2]]);
  });
});
