import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

test("a measurement needs a unit and a bound, and passes within its inclusive bounds only", () => {
  const { criterion, measurement } = AutoMovieCompilerCheckJudging;
  for (const refused of [
    { unit: " ", minimum: 0 },
    { unit: "m" },
    { unit: "m", minimum: 2, maximum: 1 },
  ])
    assert.deepEqual(criterion(refused), {
      state: "failed",
      message: "Provide a unit and at least one bound, with the minimum not above the maximum.",
    });
  const bounds = { unit: "m", minimum: 1, maximum: 2 };
  assert.equal(criterion(bounds), null);
  assert.equal(criterion({ unit: "m", minimum: 1, maximum: 1 }), null);
  assert.deepEqual(
    [0.5, 1, 2, 2.5, NaN].map((value: number): string => measurement(bounds, value).state),
    ["failed", "passed", "passed", "failed", "failed"],
  );
  assert.deepEqual(measurement(bounds, 1.5), { state: "passed", message: "1.5 m. Required 1 through 2 m." });
  assert.equal(measurement({ unit: "m", maximum: 2 }, 3).message, "3 m. Required −∞ through 2 m.");
  assert.equal(measurement({ unit: "m", minimum: 2 }, 3).message, "3 m. Required 2 through ∞ m.");
});
