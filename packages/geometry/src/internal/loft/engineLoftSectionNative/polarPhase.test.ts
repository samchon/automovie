import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { polarPhase } from "./polarPhase";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";

describe("polarPhase", () => {
  test("differentiates rho e_r twice by the polar product rule", () => {
    // Along +x: e_r = (1, 0), e_turn = (0, 1). p' = rho' e_r + rho e_turn and
    // p'' = (rho'' - rho) e_r + 2 rho' e_turn.
    const out: IAutoMovieLoftSectionPhase = polarPhase(
      { p: [2, 0], radial: [1, 0], turn: [0, 1] },
      [2, 0.5, -3],
    );
    assert.deepEqual(out, { p: [2, 0], t: [0.5, 2], tt: [-5, 1] });
  });

  test("reads a circle's tangent and inward acceleration along any ray", () => {
    const c: number = Math.cos(1);
    const s: number = Math.sin(1);
    const out: IAutoMovieLoftSectionPhase = polarPhase(
      { p: [4 * c, 4 * s], radial: [c, s], turn: [-s, c] },
      [4, 0, 0],
    );
    assert.deepEqual(out.t, [-4 * s, 4 * c]);
    assert.deepEqual(out.tt, [-4 * c, -4 * s]);
  });
});
