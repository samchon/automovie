
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { lengthRefusal } from "./lengthRefusal";

describe("lengthRefusal", () => {
  test("refuses a bone by its axis and measured length", () => {
    assert.deepEqual(lengthRefusal("end", -0), {
      success: false,
      type: "length",
      axis: "end",
      value: -0,
      feasible: null,
      fix: "Give the bone a positive length.",
    });
  });
});
