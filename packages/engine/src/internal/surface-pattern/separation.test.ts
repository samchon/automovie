import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { separation } from "./separation";

const A = [{ u: 0, v: 0 }, { u: 1, v: 0 }, { u: 1, v: 1 }, { u: 0, v: 1 }];

function shifted(du: number, dv: number): { u: number; v: number }[] {
  return A.map((p: { u: number; v: number }): { u: number; v: number } => ({ u: p.u + du, v: p.v + dv }));
}

void test("reads the joint between parallel pieces along their edge normal", (): void => {
  assert.ok(Math.abs(separation(A, shifted(1.25, 0)) - 0.25) < 1e-12);
});

void test("reports overlap as a negative gap", (): void => {
  assert.ok(Math.abs(separation(A, shifted(0.75, 0)) + 0.25) < 1e-12);
});

void test("takes the largest separating axis for a diagonal neighbour", (): void => {
  // Offset (2, 1.5): the u axis separates by 1, the v axis by 0.5.
  assert.ok(Math.abs(separation(A, shifted(2, 1.5)) - 1) < 1e-12);
});
