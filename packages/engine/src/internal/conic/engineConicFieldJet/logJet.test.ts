import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { logJet } from "./logJet";

function close(actual: readonly number[], expected: readonly number[], tolerance: number, label: string): void {
  actual.forEach((value: number, i: number): void =>
    assert.ok(Math.abs(value - expected[i]!) <= tolerance * Math.max(1, Math.abs(expected[i]!)), `${label} ${i}: ${value} vs ${expected[i]}`),
  );
}

test("differentiates log(x) as 1/x and -1/x^2", (): void => {
  close(logJet([2, 1, 0, 0, 0, 0]), [Math.LN2, 0.5, 0, -0.25, 0, 0], 1e-15, "log");
});

test("reads log(h^2) as twice log(h)", (): void => {
  for (const [s, p] of [[0, 0], [0.3, -0.7], [-1.2, 1.5]] as const) {
    const h = ConstructionConicFieldOracle.polynomial(s, p);
    close(logJet(h.square), logJet(h.value).map((v: number): number => 2 * v), 1e-14, `${s} ${p}`);
  }
});
