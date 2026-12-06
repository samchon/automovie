import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { expJet } from "./expJet";
import { logJet } from "./logJet";

function close(actual: readonly number[], expected: readonly number[], tolerance: number, label: string): void {
  actual.forEach((value: number, i: number): void =>
    assert.ok(Math.abs(value - expected[i]!) <= tolerance * Math.max(1, Math.abs(expected[i]!)), `${label} ${i}: ${value} vs ${expected[i]}`),
  );
}

test("keeps exp(x) as every derivative of exp along one variable", (): void => {
  close(expJet([1, 1, 0, 0, 0, 0]), [Math.E, Math.E, 0, Math.E, 0, 0], 1e-15, "exp");
});

test("inverts the logarithm of h = 2 + s + p^2", (): void => {
  for (const [s, p] of [[0, 0], [0.3, -0.7], [-1.2, 1.5]] as const) {
    const h = ConstructionConicFieldOracle.polynomial(s, p);
    close(expJet(logJet(h.value)), h.value, 1e-14, `${s} ${p}`);
  }
});
