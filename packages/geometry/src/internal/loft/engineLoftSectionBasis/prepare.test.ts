import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepare } from "./prepare";
import type { ILoftSectionBasis } from "./ILoftSectionBasis";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

// Constant controls 1 at y = 0 and 3 at y = 10, both at rest. The cubic
// Hermite join is f(u) = 1 + 2 (3u^2 - 2u^3), so at u = 1/2 the value is 2,
// the station slope 2 * 6u(1 - u) / 10 = 0.3 and the curvature
// 2 * (6 - 12u) / 100 = 0.
const layer = (y: number, v: number): IAutoMovieLoftChain.ILayer => ({
  y,
  coefficients: [v, v, v, v, -v, -v, -v, -v],
  slopes: [0, 0, 0, 0, 0, 0, 0, 0],
});
const chain: IAutoMovieLoftChain = {
  name: "legacy",
  basis: "spline",
  order: 4,
  rule: "polar",
  samples: 8,
  layers: [layer(0, 1), layer(10, 3)],
};

const close = (actual: number[], expected: number[]): void =>
  expected.forEach((v: number, k: number): void =>
    assert.ok(Math.abs(actual[k]! - v) < 1e-12, `${k}: ${actual[k]} vs ${v}`),
  );

describe("prepare", () => {
  test("prepares the value row by the cubic Hermite rule", () => {
    const out: ILoftSectionBasis.IPrepared = prepare(chain, 5, 0);
    assert.equal(out.kind, "value");
    assert.equal(out.order, 4);
    assert.equal(out.rows.length, 1);
    close(out.rows[0]!, [2, 2, 2, 2, -2, -2, -2, -2]);
  });

  test("prepares value, slope and curvature rows", () => {
    const out: ILoftSectionBasis.IPrepared = prepare(chain, 5, 2);
    assert.equal(out.kind, "jet");
    close(out.rows[0]!, [2, 2, 2, 2, -2, -2, -2, -2]);
    close(out.rows[1]!, [0.3, 0.3, 0.3, 0.3, -0.3, -0.3, -0.3, -0.3]);
    close(out.rows[2]!, [0, 0, 0, 0, 0, 0, 0, 0]);
  });

  test("refuses a chain without a spline basis", () => {
    const { basis: _, ...harmonic } = chain;
    assert.throws(() => prepare(harmonic, 5, 0), /complete spline basis/);
  });
});
