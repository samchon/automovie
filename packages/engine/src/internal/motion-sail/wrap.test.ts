import assert from "node:assert/strict";
import { describe, test } from "vitest";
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
