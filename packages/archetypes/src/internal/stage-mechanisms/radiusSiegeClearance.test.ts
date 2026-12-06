import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { radiusSiegeClearance } from "./radiusSiegeClearance";

/** The binary64 value just below a positive one. */
function below(value: number): number {
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value);
  view.setBigUint64(0, view.getBigUint64(0) - 1n);
  return view.getFloat64(0);
}

test("keeps the authored cap when it already fits", (): void => {
  assert.equal(radiusSiegeClearance(0.2, (radius) => radius <= 0.3), 0.2);
});

test("finds the largest binary64 radius a monotone support admits", (): void => {
  assert.equal(radiusSiegeClearance(1, (radius) => radius <= 0.3), 0.3);
  assert.equal(radiusSiegeClearance(1, (radius) => radius < 0.3), below(0.3));
  assert.equal(radiusSiegeClearance(1, (radius) => radius <= 1e-300), 1e-300);
});

test("refuses a cap of zero, a support the zero limit already breaks, and a support only zero meets", (): void => {
  for (const [maximum, fits] of [
    [0, (): boolean => true],
    [-1, (): boolean => true],
    [1, (radius: number): boolean => radius > 0],
    [1, (radius: number): boolean => radius === 0],
  ] satisfies [number, (radius: number) => boolean][])
    assert.throws(() => radiusSiegeClearance(maximum, fits), RangeError);
});
