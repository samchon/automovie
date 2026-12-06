import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { partOf } from "./partOf";

describe("partOf", () => {
  test("names each segment's body part", () => {
    assert.deepStrictEqual((["upper", "lower", "hand"] as const).map(partOf), ["upperArm", "lowerArm", "hand"]);
  });
});
