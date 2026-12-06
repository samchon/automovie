import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refused } from "./refused";

describe("refused", () => {
  test("gives each kind its own fix and no feasible range", () => {
    const fixes: Record<string, string> = {
      size: "Supply dimensions in the stated range.",
      luff: "Choose a drawing heading across the wind.",
      capsize: "Reef the sail or reduce the turn rate.",
      speed: "Choose a speed in the planing range.",
      porpoise: "Move the centre of mass forward.",
    };
    for (const type of ["size", "luff", "capsize", "speed", "porpoise"] as const)
      assert.deepEqual(refused(type, "axis", -2), {
        success: false,
        type,
        axis: "axis",
        value: -2,
        feasible: null,
        fix: fixes[type],
      });
  });
});
