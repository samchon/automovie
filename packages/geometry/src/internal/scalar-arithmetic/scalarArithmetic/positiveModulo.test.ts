import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { positiveModulo } from "./positiveModulo";

describe("positiveModulo", () => {
  test("keeps the remainder inside [0, period), folding a tiny negative onto zero", () => {
    for (const [value, expected] of [
      [370.5, 10.5],
      [-1, 359],
      [-360, 0],
      // -1e-20 + 360 rounds to 360, which is the period itself.
      [-1e-20, 0],
    ] as const)
      assert.ok(positiveModulo(value, 360) === expected, `${value}`);
  });
});
