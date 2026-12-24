import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { captureBasis } from "./captureBasis";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

// Constant controls 1 at y = 0 and 3 at y = 10, at rest: the cubic Hermite
// join reads 2, slope 0.3 and curvature 0 at y = 5.
const layer = (y: number, v: number): IAutoMovieLoftChain.ILayer => ({
  y,
  coefficients: [v, v, -v, -v],
  slopes: [0, 0, 0, 0],
});
const chain: IAutoMovieLoftChain = {
  name: "capture",
  basis: "spline",
  order: 2,
  rule: "polar",
  samples: 4,
  layers: [layer(0, 1), layer(10, 3)],
};

describe("captureBasis", () => {
  test("captures the second-order basis rows at a station", () => {
    const out = captureBasis(chain, 5);
    assert.equal(out.kind, "basis");
    assert.equal(out.order, 2);
    const want: number[][] = [[2, 2, -2, -2], [0.3, 0.3, -0.3, -0.3], [0, 0, 0, 0]];
    out.rows.forEach((row: number[], k: number): void =>
      row.forEach((v: number, q: number): void =>
        assert.ok(Math.abs(v - want[k]![q]!) < 1e-12, `${k} ${q}`),
      ),
    );
  });

  test("captures a layer's own rows exactly", () => {
    assert.deepEqual(captureBasis(chain, 0).rows[0], [1, 1, -1, -1]);
  });

  test("passes on a chain without a spline basis", () => {
    const { basis: _, ...harmonic } = chain;
    assert.throws(() => captureBasis(harmonic, 5), /complete spline basis/);
  });
});
