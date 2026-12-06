import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { wrap } from "./wrap";

describe("wrap", () => {
  test("maps any angle into [−180, 180) degrees", () => {
    assert.equal(wrap(0), 0);
    assert.equal(wrap(190), -170);
    assert.equal(wrap(-190), 170);
    assert.equal(wrap(180), -180);
    assert.equal(wrap(-180), -180);
    assert.equal(wrap(540), -180);
    assert.equal(wrap(-725), -5);
  });
});
