import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { divideJet } from "./divideJet";

function close(actual: readonly number[], expected: readonly number[], tolerance: number, label: string): void {
  actual.forEach((value: number, i: number): void =>
    assert.ok(Math.abs(value - expected[i]!) <= tolerance * Math.max(1, Math.abs(expected[i]!)), `${label} ${i}: ${value} vs ${expected[i]}`),
  );
}

test("differentiates x / y by the quotient rule", (): void => {
  // x = 2 + s, y = 5 + p: q = x/y, q_s = 1/y, q_p = -x/y^2, q_sp = -1/y^2, q_pp = 2x/y^3.
  close(divideJet([2, 1, 0, 0, 0, 0], [5, 0, 1, 0, 0, 0]), [0.4, 0.2, -0.08, 0, -0.04, 0.032], 1e-15, "quotient");
});

test("inverts the closed powers of h = 2 + s + p^2", (): void => {
  for (const [s, p] of [[0, 0], [0.3, -0.7], [-1.2, 1.5]] as const) {
    const h = ConstructionConicFieldOracle.polynomial(s, p);
    close(divideJet(h.square, h.value), h.value, 1e-14, `square / h ${s} ${p}`);
    close(divideJet(h.cube, h.square), h.value, 1e-14, `cube / square ${s} ${p}`);
  }
});
