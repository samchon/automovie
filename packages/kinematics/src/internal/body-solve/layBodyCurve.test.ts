import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IBodyCurve } from "./IBodyCurve";
import { layBodyCurve } from "./layBodyCurve";

/** The value and the rate of a curve through some values. */
const show = (curve: IBodyCurve, values: readonly number[]) => (time: number, left: boolean = false): readonly [number, number] =>
  curve.read(time, left).reduce<readonly [number, number]>(([value, moving], share) =>
    [value + share.value * values[share.control]!, moving + share.rate * values[share.control]!], [0, 0]);
const near = (actual: number, expected: number, label: string): void =>
  assert.ok(Math.abs(actual - expected) < 1e-12, `${label}: ${actual}, not ${expected}`);
const plain = (times: readonly number[]): IBodyCurve.IControl[] => times.map((time) => ({ time, side: null }));

describe("layBodyCurve", () => {
  it("takes the rates that NumPy gives to unevenly spaced values", () => {
    // `TestGradient.test_spacing`, `fdx_uneven_ord1`.
    const times: readonly number[] = [0, 0.5, 1, 3, 5, 7];
    const at = show(layBodyCurve({ controls: plain(times), ramp: 10, from: 0, to: 7, rests: () => false }), [0, 2, 3, 4, 5, 5]);
    for (const [i, expected] of [4, 3, 1.7, 0.5, 0.25, 0].entries()) near(at(times[i]!)[1], expected, `${times[i]}`);
  });

  it("runs along a parabola between controls that lie on it", () => {
    const law = (time: number): number => 3 * time * time - 2 * time + 1;
    const times: readonly number[] = [0, 0.4, 1, 1.3, 2];
    const at = show(layBodyCurve({ controls: plain(times), ramp: 5, from: 0, to: 2, rests: () => false }), times.map(law));
    for (const time of [0.4, 0.7, 1, 1.1, 1.3]) {
      const [value, rate] = at(time);
      near(value, law(time), `${time}`);
      near(rate, 6 * time - 2, `rate at ${time}`);
    }
  });

  it("comes and goes over one ramp around a lone control", () => {
    const at = show(layBodyCurve({ controls: plain([5]), ramp: 0.5, from: 0, to: 10, rests: () => true }), [2]);
    for (const time of [0, 4.5, 5.5, 10]) assert.deepEqual(at(time).map(Math.abs), [0, 0], `${time}`);
    assert.deepEqual(at(5).map(Math.abs), [2, 0]);
    // Half of a cubic that starts and ends level is half of its rise, at one and a half times its mean rate.
    near(at(4.75)[0], 1, "half way");
    near(at(4.75)[1], 6, "rate half way");
  });

  it("keeps the value of a control where the motion ends within the ramp", () => {
    const at = show(layBodyCurve({ controls: plain([0.2, 9.8]), ramp: 0.5, from: 0, to: 10, rests: () => true }), [1, 3]);
    assert.deepEqual([0, 0.2, 9.8, 10].map((time) => at(time)[0]), [1, 1, 3, 3]);
    assert.deepEqual(at(5).map(Math.abs), [0, 0]);
  });

  it("returns to the reference between two controls only where that may be shown", () => {
    const lay = (rests: boolean) =>
      show(layBodyCurve({ controls: plain([2, 6]), ramp: 0.5, from: 0, to: 8, rests: () => rests }), [1, 1]);
    near(lay(true)(4)[0], 0, "rest");
    near(lay(false)(4)[0], 1, "through");
  });

  it("keeps a value to the end where the reference may be shown nowhere behind it", () => {
    const at = show(layBodyCurve({ controls: plain([2]), ramp: 0.5, from: 0, to: 8, rests: () => false }), [3]);
    for (const time of [0, 1.9, 2, 5, 8]) assert.deepEqual(at(time).map(Math.abs), [3, 0], `${time}`);
  });

  it("runs straight through uneven controls on a line, and past a long level span by little", () => {
    const at = (values: readonly number[]) =>
      show(layBodyCurve({ controls: plain([0, 0.1, 3, 4]), ramp: 5, from: 0, to: 4, rests: () => false }), values);
    for (const time of [0.05, 0.1, 1, 2.9, 3.5]) near(at([0, 0.1, 3, 4])(time)[0], time, `line at ${time}`);
    // The change rises by one in the first span and stays. No later value may leave it by more than that rise.
    for (let time: number = 0.1; time <= 4; time += 0.1) assert.ok(Math.abs(at([0, 1, 1, 1])(time)[0] - 1) < 1, `${time}`);
  });

  it("has a value of its own on either side of a jump", () => {
    const controls: IBodyCurve.IControl[] = [{ time: 1, side: null }, { time: 2, side: "left" }, { time: 2, side: "right" }, { time: 3, side: null }];
    const at = show(layBodyCurve({ controls, ramp: 5, from: 1, to: 3, rests: () => false }), [0, 1, 5, 7]);
    assert.deepEqual([at(2, true), at(2)], [[1, 1], [5, 2]]);
    near(at(1.5)[0], 0.5, "before");
    near(at(2.5)[0], 6, "after");
  });

  it("shows no change without a control", () => {
    assert.deepEqual(layBodyCurve({ controls: [], ramp: 1, from: 0, to: 1, rests: () => true }).read(0.5, false), []);
  });
});
