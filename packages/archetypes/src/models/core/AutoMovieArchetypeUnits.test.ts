import { AutoMovieCoreModelCompiler } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeUnits } from "./AutoMovieArchetypeUnits";

describe("AutoMovieArchetypeUnits", (): void => {
  test("computes a tyre's outer diameter from its metric size and rim inches", (): void => {
    const tyre = (width: number, aspect: number, rim: number): number =>
      AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, {
        width,
        aspect,
        rim,
      });
    assert.ok(Math.abs(tyre(185, 60, 15) - 0.603) <= 1e-9);
    // 225/45R17 has a 431.8 mm rim and 202.5 mm of sidewall.
    assert.ok(Math.abs(tyre(225, 45, 17) - 0.6343) <= 1e-9);
  });
});
