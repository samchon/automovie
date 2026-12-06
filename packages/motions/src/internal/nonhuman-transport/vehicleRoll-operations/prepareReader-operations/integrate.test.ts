import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { INode } from "../INode";
import type { IQuadrature } from "../IQuadrature";
import type { IVehicleRollGridInput } from "../IVehicleRollGridInput";
import { integrate } from "./integrate";

function node(speed: number, reverse: boolean, weight: number): INode {
  const state: IVehicleRollGridInput = { distance: 0, curvature: 0, grade: 0, reverse, speed };
  return { state, weight };
}

describe("integrate", () => {
  test("sums each node's weighted excess and scales by the half width", () => {
    // Two-point Gauss over a 2 s piece: weights 1, half width 1; excess v (k - 1).
    const quadrature: IQuadrature = { nodes: [node(2, false, 1), node(4, false, 1)], half: 1 };
    assert.equal(integrate(quadrature, (): number => 1.5, false), 1 + 2);
  });

  test("adds nothing where the factor is exactly 1", () => {
    const quadrature: IQuadrature = { nodes: [node(2, true, 1), node(4, false, 1)], half: 3 };
    assert.equal(integrate(quadrature, (): number => 1, true), 0);
  });

  test("subtracts reverse travel when signed", () => {
    const quadrature: IQuadrature = { nodes: [node(2, true, 1), node(2, false, 1)], half: 1 };
    assert.equal(integrate(quadrature, (): number => 2, true), 0);
    assert.equal(integrate(quadrature, (): number => 2, false), 4);
  });
});
