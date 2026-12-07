import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { admitted } from "./admitted";

describe("admitted", () => {
  test("reads an admitted value", () => {
    assert.equal(admitted({ success: true, value: 7 }), 7);
  });

  test("throws the refusal's reason", () => {
    assert.throws(() => admitted({ success: false, reason: "no frame" }), /^Error: no frame$/);
  });
});
