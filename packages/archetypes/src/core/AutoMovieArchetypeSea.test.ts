import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeSea as Sea } from "../index";

const ROUNDING: number = 128 * Number.EPSILON;

describe("Sea surface", (): void => {
  test("returns a flat surface and zero slope for calm water", (): void => {
    const sea: Sea.ISea = Sea.of({ height: 0, heading: 45, seed: 1 });
    assert.deepEqual(sea.components, []);
    assert.deepEqual([sea.crest, sea.steepest, sea.elevation(1, 2, 3)], [0, 0, 0]);
    assert.deepEqual(sea.slope(1, 2, 3), { x: 0, z: 0 });
  });

  test("refuses negative or unrepresentable significant wave heights", (): void => {
    for (const height of [-1, Number.MIN_VALUE, Number.MAX_VALUE])
      assert.throws(() => Sea.of({ height, seed: 24 }), { axis: "height", value: height });
  });

  test("retains deep-water dispersion, variance and phase at extreme representable scales", (): void => {
    const seed: number = 24;
    const baseline: Sea.ISea = Sea.of({ height: 1, seed });
    for (const height of [1e-180, 1e180]) {
      const sea: Sea.ISea = Sea.of({ height, seed });
      assert.ok(sea.components.length > 0);
      assert.equal(sea.components.length, baseline.components.length);
      for (const [index, part] of sea.components.entries()) {
        const base = baseline.components[index]!;
        near(part.frequency * Math.sqrt(height) / base.frequency, 1);
        near(part.wavenumber * height / base.wavenumber, 1);
        near(part.amplitude / height / base.amplitude, 1);
        near(Math.sqrt(9.80665 * part.wavenumber) / (2 * Math.PI * part.frequency), 1);
        assert.equal(part.phase, base.phase);
      }
      // Significant wave height is four times the standard deviation of the component sum.
      const amplitudes: number[] = sea.components.map(({ amplitude }): number => amplitude / height);
      assert.ok(Math.abs(4 * Math.hypot(...amplitudes) / Math.SQRT2 - 1) <= 0.02);
    }
  });

  test("wraps bearings and varies an eastbound spectrum only with its east coordinate", (): void => {
    const diagonal: Sea.ISea = Sea.of({ height: 1, heading: 45, seed: 1 });
    const wrapped: Sea.ISea = Sea.of({ height: 1, heading: 405, seed: 1 });
    assert.equal(wrapped.elevation(2, 3, 4), diagonal.elevation(2, 3, 4));
    assert.deepEqual(wrapped.slope(2, 3, 4), diagonal.slope(2, 3, 4));

    const east: Sea.ISea = Sea.of({ height: 2, heading: 90, seed: 24 });
    const fullTurn: Sea.ISea = Sea.of({ height: 2, heading: 450, seed: 24 });
    near(fullTurn.elevation(2, -3, 1), east.elevation(2, 9, 1));
    near(fullTurn.slope(2, -3, 1).x, east.slope(2, 9, 1).x);
    near(fullTurn.slope(2, -3, 1).z, 0);
  });

  test("heaves the deck and aligns its up axis to an authored sloping plane", (): void => {
    const sea: Sea.ISea = {
      heading: 0,
      components: [],
      crest: 4,
      steepest: Math.sqrt(5) / 4,
      elevation: (x: number, z: number, seconds: number): number => x / 2 - z / 4 + seconds,
      slope: (): { x: number; z: number } => ({ x: 0.5, z: -0.25 }),
    };
    const deck: IAutoMovieTransform = {
      translation: { x: 2, y: 7, z: 4 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const floated: IAutoMovieTransform = Sea.floated(sea, deck, 3);
    assert.deepEqual(floated.translation, { x: 2, y: 10, z: 4 });
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(floated.rotation, { x: 0, y: 1, z: 0 });
    const length: number = Math.sqrt(21);
    near(up.x, -2 / length);
    near(up.y, 4 / length);
    near(up.z, 1 / length);
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= ROUNDING, `Expected ${expected}, got ${actual}`);
}
