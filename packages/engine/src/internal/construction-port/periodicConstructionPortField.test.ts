import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { periodicConstructionPortField } from "./periodicConstructionPortField";

describe("periodicConstructionPortField", () => {
  const turn: number = 2 * Math.PI;
  const values: number[] = [1, 3, 2, 0, -1, 0];
  const field = periodicConstructionPortField(values);

  test("passes through its values at uniform clocks, periodically", () => {
    values.forEach((value: number, k: number): void => {
      assert.ok(Math.abs(field.at((turn * k) / values.length)[0] - value) < 1e-12, `${k}`);
      assert.ok(Math.abs(field.at((turn * k) / values.length + turn)[0] - value) < 1e-12, `${k} + turn`);
    });
  });

  test("reads a constant as flat", () => {
    const flat = periodicConstructionPortField([2, 2, 2, 2]);
    const [value, first, second] = flat.at(1.3);
    assert.ok(Math.abs(value - 2) < 1e-12 && Math.abs(first) < 1e-12 && Math.abs(second) < 1e-12);
  });

  test("reads derivatives matching central differences", () => {
    const h: number = 1e-4;
    for (const c of [0.4, 2.2, 5]) {
      const [value, first, second] = field.at(c);
      const plus: number = field.at(c + h)[0];
      const minus: number = field.at(c - h)[0];
      assert.ok(Math.abs(first - (plus - minus) / (2 * h)) < 1e-6, `${c}`);
      assert.ok(Math.abs(second - (plus - 2 * value + minus) / (h * h)) < 1e-4, `${c}`);
    }
  });

  test("bounds every value and slope over the whole turn", () => {
    for (let k: number = 0; k <= 600; k++) {
      const [value, first] = field.at((turn * k) / 600);
      assert.ok(value >= field.bounds[0] - 1e-12 && value <= field.bounds[1] + 1e-12, `value at ${k}`);
      assert.ok(first >= field.slopes[0] - 1e-9 && first <= field.slopes[1] + 1e-9, `slope at ${k}`);
    }
  });

  test("encloses the values of any interval in its range", () => {
    const [low, high] = field.range(0.5, 1.5);
    for (let k: number = 0; k <= 100; k++) {
      const value: number = field.at(0.5 + k / 100)[0];
      assert.ok(value >= low - 1e-12 && value <= high + 1e-12, `${k}`);
    }
    assert.deepEqual(field.range(0, 2 * turn), field.bounds);
  });
});
