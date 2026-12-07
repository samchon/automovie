import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createIdentityArticulations } from "./createIdentityArticulations";

describe("createIdentityArticulations", () => {
  test("fills each four-component row with the identity quaternion (0, 0, 0, 1)", () => {
    assert.deepEqual(
      [...createIdentityArticulations(3)],
      [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
    );
  });

  test("returns an empty buffer for no rows", () => {
    assert.equal(createIdentityArticulations(0).length, 0);
  });
});
