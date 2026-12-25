import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { GAUSS_LEGENDRE_8_NODES } from "./GAUSS_LEGENDRE_8_NODES";
import { gaussLegendreRule } from "./gaussLegendreRule";

describe("gaussLegendreRule", () => {
  test("integrates every power up to twice its count less one", () => {
    for (const count of [1, 2, 3, 4, 7, 12, 40]) {
      const { nodes, weights } = gaussLegendreRule(count);
      assert.equal(nodes.length, count);
      for (let power: number = 0; power < 2 * count; power++) {
        const sum: number = nodes.reduce((total: number, x: number, i: number): number => total + weights[i]! * x ** power, 0);
        assert.ok(Math.abs(sum - (power % 2 === 0 ? 2 / (power + 1) : 0)) <= 1e-14, `${count} nodes, power ${power}: ${sum}`);
      }
    }
  });
  test("gives the published nodes of the eight-node rule", () => {
    const { nodes } = gaussLegendreRule(8);
    for (const node of GAUSS_LEGENDRE_8_NODES)
      assert.ok(nodes.some((x: number): boolean => Math.abs(Math.abs(x) - Math.abs(node)) <= 1e-15), `${node}`);
  });
});
