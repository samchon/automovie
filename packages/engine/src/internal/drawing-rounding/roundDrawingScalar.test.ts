import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { roundDrawingScalar } from "./roundDrawingScalar";

void test("rounds to the micrometre drawing grid", (): void => {
  assert.equal(roundDrawingScalar(1.2345674), 1.234567);
  assert.equal(roundDrawingScalar(1.2345676), 1.234568);
  assert.equal(roundDrawingScalar(-2.5000004), -2.5);
  assert.equal(roundDrawingScalar(3), 3);
});

void test("writes a value that rounds to zero as positive zero", (): void => {
  assert.ok(Object.is(roundDrawingScalar(-0), 0));
  assert.ok(Object.is(roundDrawingScalar(-4e-7), 0));
  assert.ok(Object.is(roundDrawingScalar(4e-7), 0));
});
