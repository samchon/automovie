import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { GAUSS_LEGENDRE_8 } from "./GAUSS_LEGENDRE_8";

const { nodes, weights } = GAUSS_LEGENDRE_8;

describe("GAUSS_LEGENDRE_8", () => {
  test("has the published nodes and weights", () => {
    // Abramowitz and Stegun, table 25.4, the positive half.
    const published = [
      [0.1834346424956498, 0.362683783378362], [0.525532409916329, 0.3137066458778873],
      [0.7966664774136267, 0.2223810344533745], [0.9602898564975363, 0.1012285362903763],
    ] as const;
    for (const [i, [node, weight]] of published.entries()) {
      assert.ok(Math.abs(nodes[4 + i]! - node) <= 1e-15, `${nodes[4 + i]}`);
      assert.ok(Math.abs(weights[4 + i]! - weight) <= 1e-15, `${weights[4 + i]}`);
    }
  });

  test("its nodes are the zeros of the Legendre polynomial P8", () => {
    // Bonnet's recurrence (n + 1) P_{n+1} = (2n + 1) x P_n - n P_{n-1}.
    const legendre8 = (x: number): number => {
      let before: number = 1;
      let current: number = x;
      for (let n: number = 1; n < 8; n++) {
        const next: number = ((2 * n + 1) * x * current - n * before) / (n + 1);
        before = current;
        current = next;
      }
      return current;
    };
    for (const x of nodes) assert.ok(Math.abs(legendre8(x)) <= 1e-14, `${x}`);
  });

  test("its nodes ascend symmetrically about zero", () => {
    for (let i: number = 0; i < 8; i++) {
      assert.equal(nodes[i], -nodes[7 - i]!);
      if (i > 0) assert.ok(nodes[i]! > nodes[i - 1]!);
    }
  });

  test("integrates every monomial through degree 15 exactly on [-1, 1]", () => {
    // The integral of x^k over [-1, 1] is 2 / (k + 1) for even k and 0 for odd k.
    for (let k: number = 0; k <= 15; k++) {
      let sum: number = 0;
      for (let i: number = 0; i < 8; i++) sum += weights[i]! * nodes[i]! ** k;
      assert.ok(Math.abs(sum - (k % 2 === 0 ? 2 / (k + 1) : 0)) <= 1e-15, `x^${k}: ${sum}`);
    }
  });

  test("misses x^16, the first degree that it cannot integrate", () => {
    let sum: number = 0;
    for (let i: number = 0; i < 8; i++) sum += weights[i]! * nodes[i]! ** 16;
    assert.ok(Math.abs(sum - 2 / 17) > 1e-6);
  });
});
