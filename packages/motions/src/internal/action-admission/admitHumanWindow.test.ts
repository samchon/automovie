import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { admitHumanWindow } from "./admitHumanWindow";

describe("admitHumanWindow", () => {
  test("admits any window that closes strictly after it opens", () => {
    assert.doesNotThrow(() => admitHumanWindow("to", "land", 0.25, 0.25 + 1e-9));
    assert.doesNotThrow(() => admitHumanWindow("to", "land", 0, 1.5));
  });

  test("refuses a zero-length or reversed window with an open lower bound", () => {
    for (const [start, end] of [
      [0.5, 0.5],
      [0.8, 0.4],
    ] as const)
      assert.throws(() => admitHumanWindow("follow.to", "settle", start, end), {
        name: "HumanRefusal",
        kind: "parameter",
        axis: "follow.to",
        value: "settle",
        feasible: {
          kind: "range",
          minimum: start,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
      });
  });
});
