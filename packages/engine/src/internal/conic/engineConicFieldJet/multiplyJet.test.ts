import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { multiplyJet } from "./multiplyJet";

function close(actual: readonly number[], expected: readonly number[], tolerance: number, label: string): void {
  actual.forEach((value: number, i: number): void =>
    assert.ok(Math.abs(value - expected[i]!) <= tolerance * Math.max(1, Math.abs(expected[i]!)), `${label} ${i}: ${value} vs ${expected[i]}`),
  );
}

test("applies the product rule with the full Hessian", (): void => {
  // x = 2 + s and y = 5 + p: xy has gradient (5, 2) and the single mixed second partial 1.
  assert.deepEqual(multiplyJet([2, 1, 0, 0, 0, 0], [5, 0, 1, 0, 0, 0]), [10, 5, 2, 0, 1, 0]);
});

test("reproduces the closed square and cube of h = 2 + s + p^2", (): void => {
  for (const [s, p] of [[0, 0], [0.3, -0.7], [-1.2, 1.5]] as const) {
    const h = ConstructionConicFieldOracle.polynomial(s, p);
    close(multiplyJet(h.value, h.value), h.square, 1e-15, `square ${s} ${p}`);
    close(multiplyJet(h.square, h.value), h.cube, 1e-15, `cube ${s} ${p}`);
  }
});
