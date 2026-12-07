import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { refusePlaneContact } from "./refusePlaneContact";

describe("refusePlaneContact", () => {
  test("refuses one plane-contact field with no feasible value", () => {
    assert.deepEqual(refusePlaneContact("span", "span.end", 0, "End after the start."), {
      success: false,
      type: "span",
      axis: "span.end",
      value: 0,
      feasible: null,
      fix: "End after the start.",
    });
  });
});
