import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cartesianJet } from "./cartesianJet";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";

describe("cartesianJet", () => {
  test("places the station terms of the radial Hessian on the ray frame", () => {
    // Along +z: e_r = (0, 1), e_turn = (-1, 0); Hessian [r, s, phi, ss, sphi, phiphi].
    const out: IAutoMovieLoftSectionJet = cartesianJet(
      { p: [0, 3], radial: [0, 1], turn: [-1, 0] },
      [3, 0.25, 0.5, -2, 4, 1],
    );
    assert.deepEqual(out.p, [0, 3]);
    assert.deepEqual(out.t, [-3, 0.5]);
    assert.deepEqual(out.tt, [-1, -2]);
    assert.deepEqual(out.s, [0, 0.25]);
    assert.deepEqual(out.ss, [-0, -2]);
    // st = rho_s,phi e_r + rho_s e_turn.
    assert.deepEqual(out.st, [-0.25, 4]);
  });
});
