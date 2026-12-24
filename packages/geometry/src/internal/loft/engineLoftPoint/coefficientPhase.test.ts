import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { coefficientPhase } from "./coefficientPhase";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

describe("coefficientPhase", () => {
  test("splits the section reading into its point and phase tangent", () => {
    // [x0, x1c, x1s, z0, z1c, z1s]: x = 3 cos t, z = 3 sin t.
    const chain = { name: "c", order: 1, rule: "polar", samples: 4, layers: [] } as unknown as IAutoMovieLoftChain;
    const at = coefficientPhase(chain, [0, 3, 0, 0, 0, 3], Math.PI / 2);
    assert.ok(Math.abs(at.p[0]) < 1e-12 && Math.abs(at.p[1] - 3) < 1e-12, `${at.p}`);
    assert.ok(Math.abs(at.t[0] + 3) < 1e-12 && Math.abs(at.t[1]) < 1e-12, `${at.t}`);
  });
});
