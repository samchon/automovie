import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { sqrtJet } from "./sqrtJet";

function close(actual: readonly number[], expected: readonly number[], tolerance: number, label: string): void {
  actual.forEach((value: number, i: number): void =>
    assert.ok(Math.abs(value - expected[i]!) <= tolerance * Math.max(1, Math.abs(expected[i]!)), `${label} ${i}: ${value} vs ${expected[i]}`),
  );
}

test("differentiates sqrt(x) as 1/(2 sqrt x) and -1/(4 x^1.5)", (): void => {
  close(sqrtJet([4, 1, 0, 0, 0, 0]), [2, 0.25, 0, -1 / 32, 0, 0], 1e-15, "sqrt");
});

test("recovers h from the closed square of h = 2 + s + p^2", (): void => {
  for (const [s, p] of [[0, 0], [0.3, -0.7], [-1.2, 1.5]] as const) {
    const h = ConstructionConicFieldOracle.polynomial(s, p);
    close(sqrtJet(h.square), h.value, 1e-14, `${s} ${p}`);
  }
});
