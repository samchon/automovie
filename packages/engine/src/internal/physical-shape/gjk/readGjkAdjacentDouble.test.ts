import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { readGjkAdjacentDouble } from "./readGjkAdjacentDouble";

/** IEEE nextafter by the bit pattern, independent of the perturbation. */
function adjacent(value: number, upper: boolean): number {
  if (value === Infinity && upper) return Infinity;
  if (value === -Infinity && !upper) return -Infinity;
  if (value === 0) return upper ? Number.MIN_VALUE : -Number.MIN_VALUE;
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value);
  const bits: bigint = view.getBigUint64(0);
  view.setBigUint64(0, value > 0 === upper ? bits + 1n : bits - 1n);
  return view.getFloat64(0);
}

const VALUES: readonly number[] = [
  1, -1, 2, -2, 0.1, 3, 1 - Number.EPSILON / 2, 2 ** 1000, -(2 ** -1000),
  2 ** -969, 2 ** -970, 2 ** -1021, 2 ** -1022, 2 ** -1022 + Number.MIN_VALUE, 3 * Number.MIN_VALUE,
  Number.MIN_VALUE, -Number.MIN_VALUE, Number.MAX_VALUE, -Number.MAX_VALUE, Infinity, -Infinity, 0,
];

describe("readGjkAdjacentDouble", () => {
  it("steps to the exact adjacent binary64 number in either direction, across binades and subnormals", () => {
    for (const value of VALUES)
      for (const upper of [true, false])
        assert.ok(Object.is(readGjkAdjacentDouble(value, upper), adjacent(value, upper)), `${value} ${upper}`);
  });

  it("keeps the zero signs: up from -MIN_VALUE is -0, and both zeros step to ±MIN_VALUE", () => {
    assert.ok(Object.is(readGjkAdjacentDouble(-Number.MIN_VALUE, true), -0));
    assert.equal(readGjkAdjacentDouble(-0, true), Number.MIN_VALUE);
    assert.equal(readGjkAdjacentDouble(0, false), -Number.MIN_VALUE);
  });

  it("keeps the infinite endpoints ordered", () => {
    assert.equal(readGjkAdjacentDouble(Infinity, false), Number.MAX_VALUE);
    assert.equal(readGjkAdjacentDouble(-Infinity, true), -Number.MAX_VALUE);
    assert.equal(readGjkAdjacentDouble(Number.MAX_VALUE, true), Infinity);
  });
});
