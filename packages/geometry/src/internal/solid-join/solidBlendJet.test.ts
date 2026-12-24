import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidBlendJet } from "./solidBlendJet";
import type { IAutoMovieBlendCrossJet } from "../../geometry/solid/IAutoMovieBlendCrossJet";

/* The quintic c(t) = (t^5, t^3 - t, 2 t^2) with its first and second derivatives. */
const c = (t: number): IAutoMovieBlendCrossJet => ({
  point: [t ** 5, t ** 3 - t, 2 * t * t],
  first: [5 * t ** 4, 3 * t * t - 1, 4 * t],
  second: [20 * t ** 3, 6 * t, 4],
});

describe("solidBlendJet", () => {
  test("reproduces a quintic from its end jets", () => {
    for (const w of [0, 0.3, 0.5, 0.75, 1]) {
      const blended: IAutoMovieBlendCrossJet = solidBlendJet(c(0), c(1), w);
      const exact: IAutoMovieBlendCrossJet = c(w);
      for (const key of ["point", "first", "second"] as const)
        for (let k: number = 0; k < 3; k++) assert(Math.abs(blended[key][k]! - exact[key][k]!) < 1e-13, `${key} ${k} at ${w}`);
    }
  });
});
