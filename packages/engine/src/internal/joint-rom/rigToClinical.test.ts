import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { rigToClinical } from "./rigToClinical";

describe("rigToClinical", () => {
  test("reads a rig angle as signed degrees from the clinical neutral", () => {
    assert.equal(rigToClinical(30, -1, 10), -20);
    assert.equal(rigToClinical(0, -1, 10), 10);
  });
});
