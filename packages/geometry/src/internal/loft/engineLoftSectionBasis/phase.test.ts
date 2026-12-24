import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { phase } from "./phase";
import type { ILoftSectionBasis } from "./ILoftSectionBasis";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";

describe("phase", () => {
  test("reads a constant section as a fixed point", () => {
    const prepared: ILoftSectionBasis.IPrepared = {
      kind: "value",
      order: 4,
      rows: [[2, 2, 2, 2, -1, -1, -1, -1]],
    };
    const out: IAutoMovieLoftSectionPhase = phase(prepared, 1.3);
    [[out.p, [2, -1]], [out.t, [0, 0]], [out.tt, [0, 0]]].forEach(([v, want]) => {
      assert.ok(Math.abs(v![0]! - want![0]!) < 1e-14);
      assert.ok(Math.abs(v![1]! - want![1]!) < 1e-14);
    });
  });

  test("reads phase derivatives that agree with central differences", () => {
    const prepared: ILoftSectionBasis.IPrepared = {
      kind: "value",
      order: 5,
      rows: [[3, 1, -2, 0.5, 4, -1, 2, 2.5, -3, 0]],
    };
    const h: number = 1e-5;
    for (const phi of [0.2, 1.9, 4.4]) {
      const at: IAutoMovieLoftSectionPhase = phase(prepared, phi);
      const before: IAutoMovieLoftSectionPhase = phase(prepared, phi - h);
      const after: IAutoMovieLoftSectionPhase = phase(prepared, phi + h);
      for (const k of [0, 1]) {
        assert.ok(Math.abs((after.p[k]! - before.p[k]!) / (2 * h) - at.t[k]!) < 1e-6, `${phi} ${k}`);
        assert.ok(Math.abs((after.t[k]! - before.t[k]!) / (2 * h) - at.tt[k]!) < 1e-5, `${phi} ${k}`);
      }
    }
  });
});
