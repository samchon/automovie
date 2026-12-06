import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { partOf } from "./partOf";

describe("partOf", () => {
  test("names each segment's body part", () => {
    assert.deepStrictEqual((["upper", "lower", "hand"] as const).map(partOf), ["upperArm", "lowerArm", "hand"]);
  });
});
