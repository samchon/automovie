import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { GRADIENT_NOISE_3_BOUND } from "./GRADIENT_NOISE_3_BOUND";
import { createGradientNoise3 } from "./createGradientNoise3";

describe("createGradientNoise3", () => {
  const seed: string = "0123456789abcdef";

  test("vanishes on lattice points", () => {
    const noise: (x: number, y: number, z: number) => number =
      createGradientNoise3(seed);
    for (const [x, y, z] of [[0, 0, 0], [3, -2, 5], [-7, 11, -1]])
      assert.equal(noise(x!, y!, z!), 0);
  });

  test("stays within [-1, 1] and repeats for one seed", () => {
    const a: (x: number, y: number, z: number) => number =
      createGradientNoise3(seed);
    const b: (x: number, y: number, z: number) => number =
      createGradientNoise3(seed);
    for (let i: number = 0; i < 64; ++i) {
      const x: number = i * 0.37 - 11;
      const y: number = i * 0.61 - 19;
      const z: number = i * 0.29 + 3;
      assert.ok(Math.abs(a(x, y, z)) <= 1);
      assert.equal(a(x, y, z), b(x, y, z));
    }
  });

  test("refuses a coordinate past the lattice bound", () => {
    assert.throws(
      () => createGradientNoise3(seed)(0, 0, -GRADIENT_NOISE_3_BOUND - 1),
      /Gradient noise z/,
    );
  });
});
