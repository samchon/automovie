import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { degrees } from "./degrees";

describe("degrees", () => {
  test("converts radians to degrees", () => {
    assert.equal(degrees(Math.PI), 180);
    assert.equal(degrees(-Math.PI / 2), -90);
    assert.equal(degrees(0), 0);
  });
});
