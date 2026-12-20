import { AutoMovieGeometryConstructionPortOperations } from "../../operations/AutoMovieGeometryConstructionPortOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { crossConstructionPortSpeed } from "./crossConstructionPortSpeed";

const periodicConstructionPortField = AutoMovieGeometryConstructionPortOperations.periodicConstructionPortField;

describe("crossConstructionPortSpeed", () => {
  const turn: number = 2 * Math.PI;

  // A single spike over a flat floor makes the ordinary periodic cubic ring below zero.
  const spike: number[] = [0.01, 0.01, 0.01, 1, 0.01, 0.01, 0.01, 0.01];

  test("returns the ordinary cubic where it stays positive", () => {
    const values: number[] = [2, 3, 2.5, 3.5, 2, 3];
    const ordinary = periodicConstructionPortField(values);
    const field = crossConstructionPortSpeed(values);
    assert.ok(ordinary.bounds[0] > 0);
    assert.deepEqual(field.bounds, ordinary.bounds);
    assert.deepEqual(field.slopes, ordinary.slopes);
    for (const clock of [0, 0.7, 2.1, 4.4, 6])
      assert.deepEqual(field.at(clock), ordinary.at(clock));
  });

  test("returns the ordinary cubic when a value is not a positive finite speed", () => {
    for (const values of [
      [1, 0, 1, 1, 1, 1],
      [1, -1, 1, 1, 1, 1],
      [1, Number.POSITIVE_INFINITY, 1, 1, 1, 1],
    ]) {
      const ordinary = periodicConstructionPortField(values);
      const field = crossConstructionPortSpeed(values);
      assert.deepEqual(field.bounds, ordinary.bounds);
      assert.deepEqual(field.at(1.3), ordinary.at(1.3));
    }
  });

  test("replaces an ordinary cubic that overshoots zero", () => {
    assert.ok(periodicConstructionPortField(spike).bounds[0] <= 0);
    assert.ok(crossConstructionPortSpeed(spike).bounds[0] > 0);
  });

  test("keeps every measured column speed and stays positive", () => {
    const field = crossConstructionPortSpeed(spike);
    spike.forEach((value: number, k: number): void => {
      const at: number = field.at((turn * k) / spike.length)[0];
      assert.ok(Math.abs(at - value) <= 1e-9 * value, `${k}`);
    });
    for (let k: number = 0; k <= 800; k++)
      assert.ok(field.at((turn * k) / 800)[0] > 0, `${k}`);
  });

  test("reads derivatives matching central differences", () => {
    const field = crossConstructionPortSpeed(spike);
    const h: number = 1e-4;
    for (const c of [0.3, 1.9, 2.4, 5.2]) {
      const [value, first, second] = field.at(c);
      const plus: number = field.at(c + h)[0];
      const minus: number = field.at(c - h)[0];
      assert.ok(Math.abs(first - (plus - minus) / (2 * h)) < 1e-5 * (1 + Math.abs(first)), `${c}`);
      assert.ok(Math.abs(second - (plus - 2 * value + minus) / (h * h)) < 1e-3 * (1 + Math.abs(second)), `${c}`);
    }
  });

  test("bounds every value and slope over the whole turn", () => {
    const field = crossConstructionPortSpeed(spike);
    for (let k: number = 0; k <= 800; k++) {
      const [value, first] = field.at((turn * k) / 800);
      assert.ok(value >= field.bounds[0] * (1 - 1e-12) && value <= field.bounds[1] * (1 + 1e-12), `value at ${k}`);
      assert.ok(first >= field.slopes[0] - 1e-9 && first <= field.slopes[1] + 1e-9, `slope at ${k}`);
    }
  });

  test("encloses the values of any interval in its range", () => {
    const field = crossConstructionPortSpeed(spike);
    const [low, high] = field.range(1.5, 3);
    assert.ok(low > 0);
    for (let k: number = 0; k <= 100; k++) {
      const value: number = field.at(1.5 + (1.5 * k) / 100)[0];
      assert.ok(value >= low * (1 - 1e-12) && value <= high * (1 + 1e-12), `${k}`);
    }
  });
});
