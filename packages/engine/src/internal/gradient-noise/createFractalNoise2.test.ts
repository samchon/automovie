import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { GRADIENT_NOISE_2_BOUND } from "./GRADIENT_NOISE_2_BOUND";
import { createFractalNoise2 } from "./createFractalNoise2";
import { createGradientNoise2 } from "./createGradientNoise2";

describe("createFractalNoise2", () => {
  const seed: string = "0123456789abcdef";

  test("reduces to the base gradient noise for one octave", () => {
    const fractal: (x: number, y: number) => number = createFractalNoise2(seed, 1, 0.5);
    const base: (x: number, y: number) => number = createGradientNoise2(seed);
    for (const [x, y] of [[0.25, 0.75], [-3.4, 8.1]])
      assert.equal(fractal(x!, y!), base(x!, y!));
  });

  test("vanishes on lattice points, which every finer octave shares", () => {
    assert.equal(createFractalNoise2(seed, 4, 0.5)(5, -3), 0);
  });

  test("stays within [-1, 1]", () => {
    const noise: (x: number, y: number) => number = createFractalNoise2(seed, 5, 0.6);
    for (let i: number = 0; i < 64; ++i)
      assert.ok(Math.abs(noise(i * 0.37, i * -0.53)) <= 1);
  });

  test("refuses the octave count, roughness and finest coordinate", () => {
    assert.throws(() => createFractalNoise2(seed, 0, 0.5), /octaves/);
    assert.throws(() => createFractalNoise2(seed, 2, 1), /roughness/);
    // With three octaves the finest lattice runs four times as fast.
    assert.throws(
      () => createFractalNoise2(seed, 3, 0.5)(GRADIENT_NOISE_2_BOUND / 2, 0),
      /Gradient noise x/,
    );
  });
});
