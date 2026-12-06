import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { GAUSS_LEGENDRE_8_NODES } from "./GAUSS_LEGENDRE_8_NODES";

describe("GAUSS_LEGENDRE_8_NODES", () => {
  test("are the zeros of the Legendre polynomial P8", () => {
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
    for (const x of GAUSS_LEGENDRE_8_NODES) assert.ok(Math.abs(legendre8(x)) <= 1e-14, `${x}`);
  });

  test("ascend symmetrically about zero", () => {
    for (let i: number = 0; i < 8; i++) {
      assert.equal(GAUSS_LEGENDRE_8_NODES[i], -GAUSS_LEGENDRE_8_NODES[7 - i]!);
      if (i > 0) assert.ok(GAUSS_LEGENDRE_8_NODES[i]! > GAUSS_LEGENDRE_8_NODES[i - 1]!);
    }
  });
});
