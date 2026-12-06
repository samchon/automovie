import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { digitKey } from "./digitKey";

describe("digitKey", () => {
  test("stops the triple as a vector at the time", () => {
    assert.deepEqual(digitKey(0.4, [0.1, -0.2, 0.3]), {
      type: "stop",
      time: 0.4,
      value: { x: 0.1, y: -0.2, z: 0.3 },
    });
  });
});
