import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { cbrtJet } from "./cbrtJet";

function close(actual: readonly number[], expected: readonly number[], tolerance: number, label: string): void {
  actual.forEach((value: number, i: number): void =>
    assert.ok(Math.abs(value - expected[i]!) <= tolerance * Math.max(1, Math.abs(expected[i]!)), `${label} ${i}: ${value} vs ${expected[i]}`),
  );
}

test("differentiates cbrt(x) as x^(-2/3)/3 and -2 x^(-5/3)/9", (): void => {
  close(cbrtJet([8, 1, 0, 0, 0, 0]), [2, 1 / 12, 0, -1 / 144, 0, 0], 1e-15, "cbrt");
});

test("recovers h from the closed cube of h = 2 + s + p^2", (): void => {
  for (const [s, p] of [[0, 0], [0.3, -0.7], [-1.2, 1.5]] as const) {
    const h = ConstructionConicFieldOracle.polynomial(s, p);
    close(cbrtJet(h.cube), h.value, 1e-14, `${s} ${p}`);
  }
});
