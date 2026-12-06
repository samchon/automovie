import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { firstKind } from "./firstKind";
import { secondKind } from "./secondKind";

describe("secondKind", () => {
  test("gives E(0) = π/2, E(1) = 1 and tabulated E(1/2)", () => {
    assert.ok(Math.abs(secondKind(0) - Math.PI / 2) <= 1e-15);
    assert.equal(secondKind(1), 1);
    assert.ok(Math.abs(secondKind(0.5) - 1.3506438810476755) <= 2e-15);
  });

  test("meets Legendre's relation at the self-complementary parameter", () => {
    // E K' + E' K - K K' = π/2 (DLMF 19.7.1) with m = m' = 1/2.
    const E: number = secondKind(0.5);
    const K: number = firstKind(0.5);
    assert.ok(Math.abs(2 * E * K - K * K - Math.PI / 2) <= 4e-15);
  });

  test("extends to negative m and refuses m above 1", () => {
    // E(-1) = √2 E(1/2) (DLMF 19.7.5).
    assert.ok(Math.abs(secondKind(-1) - Math.SQRT2 * 1.3506438810476755) <= 4e-15);
    assert.throws(() => secondKind(1.5));
  });
});
