import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { clinicalToRig } from "./clinicalToRig";

describe("clinicalToRig", () => {
  test("inverts the signed offset and keeps the inverse's negative zero", () => {
    assert.equal(clinicalToRig(-20, 10, -1), 30);
    assert.ok(Object.is(clinicalToRig(10, 10, -1), -0));
    assert.equal(clinicalToRig(13, -5, 1), 18);
  });
});
