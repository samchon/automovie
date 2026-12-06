import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineSpectralField } from "../../random/AutoMovieEngineSpectralField";
import { prepareSpectralFieldSample } from "./prepareSpectralFieldSample";

const near = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-14, `${actual} vs ${expected}`);

describe("prepareSpectralFieldSample", () => {
  test("samples one travelling cosine, its rate, gradient and shift", () => {
    // 3 cos(2x - 5t): at x = 1/2, t = 0 the phase is 1.
    const sample: AutoMovieEngineSpectralField.ISample =
      prepareSpectralFieldSample([
        { amplitude: 3, vector: { x: 2, y: 0, z: 0 }, frequency: 5, phase: 0 },
      ])({ x: 0.5, y: 7, z: -1 }, 0);
    near(sample.value, 3 * Math.cos(1));
    near(sample.rate, 15 * Math.sin(1));
    near(sample.gradient.x, -6 * Math.sin(1));
    // The horizontal shift runs along the unit wave vector.
    near(sample.shift.x, -3 * Math.sin(1));
    assert.deepEqual([sample.gradient.y, sample.gradient.z], [0, 0]);
  });

  test("advances the phase with time", () => {
    // 3 cos(2x - 5t) at x = 1/2, t = 1/5 has phase zero.
    const sample: AutoMovieEngineSpectralField.ISample =
      prepareSpectralFieldSample([
        { amplitude: 3, vector: { x: 2, y: 0, z: 0 }, frequency: 5, phase: 0 },
      ])({ x: 0.5, y: 0, z: 0 }, 0.2);
    near(sample.value, 3);
    near(sample.rate, 0);
  });

  test("sums waves and skips the shift of a zero wave vector", () => {
    const sample: AutoMovieEngineSpectralField.ISample =
      prepareSpectralFieldSample([
        { amplitude: 1, vector: { x: 0, y: 0, z: 0 }, frequency: 0, phase: 0 },
        { amplitude: 2, vector: { x: 0, y: 0, z: 0 }, frequency: 0, phase: Math.PI },
      ])({ x: 1, y: 2, z: 3 }, 4);
    near(sample.value, -1);
    assert.deepEqual(sample.shift, { x: 0, y: 0, z: 0 });
  });
});
