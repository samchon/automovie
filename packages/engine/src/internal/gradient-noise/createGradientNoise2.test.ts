import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { GRADIENT_NOISE_2_BOUND } from "./GRADIENT_NOISE_2_BOUND";
import { createGradientNoise2 } from "./createGradientNoise2";

describe("createGradientNoise2", () => {
  const seed: string = "0123456789abcdef";

  test("vanishes on lattice points", () => {
    // Each corner's offset is zero at its own lattice point and the fade
    // gives the other corners no weight there.
    const noise: (x: number, y: number) => number = createGradientNoise2(seed);
    for (const [x, y] of [[0, 0], [3, -2], [-7, 11]]) assert.equal(noise(x!, y!), 0);
  });

  test("stays within [-1, 1] and repeats for one seed", () => {
    const a: (x: number, y: number) => number = createGradientNoise2(seed);
    const b: (x: number, y: number) => number = createGradientNoise2(seed);
    for (let i: number = 0; i < 64; ++i) {
      const x: number = i * 0.37 - 11;
      const y: number = i * 0.61 - 19;
      assert.ok(Math.abs(a(x, y)) <= 1);
      assert.equal(a(x, y), b(x, y));
    }
  });

  test("draws a different field for a different seed", () => {
    assert.notEqual(
      createGradientNoise2(seed)(0.5, 0.5),
      createGradientNoise2("fedcba9876543210")(0.5, 0.5),
    );
  });

  test("refuses a coordinate past the lattice bound", () => {
    const noise: (x: number, y: number) => number = createGradientNoise2(seed);
    assert.equal(noise(GRADIENT_NOISE_2_BOUND, 0), 0);
    assert.throws(() => noise(0, GRADIENT_NOISE_2_BOUND + 1), /Gradient noise y/);
  });
});
