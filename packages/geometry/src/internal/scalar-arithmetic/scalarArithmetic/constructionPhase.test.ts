import assert from "node:assert/strict";
import { test } from "vitest";

import { constructionPhase } from "./constructionPhase";

test("construction phases retain whole-period rounding at cells and seams", () => {
  for (const period of [1, 2 * Math.PI, 0.031, 7])
    for (let i = -64; i <= 64; ++i)
      for (const delta of [-Number.EPSILON / 2, 0, Number.EPSILON / 2]) {
        const value = (i / 16 + delta) * period;
        assert.equal(constructionPhase(value, period), ((value % period) + period) % period);
      }
  assert.equal(constructionPhase(0.5 - Number.EPSILON / 4, 1), 0.5);
  assert.equal(constructionPhase(1 - Number.EPSILON / 2, 1), 0);
});
