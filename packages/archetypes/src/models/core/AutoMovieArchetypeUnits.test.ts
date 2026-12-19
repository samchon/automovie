import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeUnits } from "./AutoMovieArchetypeUnits";

describe("AutoMovieArchetypeUnits", (): void => {
  test("computes a tyre's outer diameter from its metric size and rim inches", (): void => {
    assert.ok(Math.abs(AutoMovieArchetypeUnits.tyre(185, 60, 15) - 0.603) <= 1e-9);
    // 225/45R17 has a 431.8 mm rim and 202.5 mm of sidewall.
    assert.ok(Math.abs(AutoMovieArchetypeUnits.tyre(225, 45, 17) - 0.6343) <= 1e-9);
  });
});
