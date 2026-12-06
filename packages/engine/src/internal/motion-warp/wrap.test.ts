import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { wrap } from "./wrap";

describe("wrap", () => {
  test("keeps an angle already in (-180, 180]", () => {
    for (const a of [0, 45, -90, 179.5, 180]) assert.equal(wrap(a), a);
  });
  test("maps -180 to 180 so the interval stays half-open", () => {
    assert.equal(wrap(-180), 180);
    assert.equal(wrap(540), 180);
  });
  test("removes whole turns in both directions", () => {
    assert.equal(wrap(370), 10);
    assert.equal(wrap(-370), -10);
    assert.equal(wrap(725), 5);
    assert.equal(wrap(190), -170);
  });
});
