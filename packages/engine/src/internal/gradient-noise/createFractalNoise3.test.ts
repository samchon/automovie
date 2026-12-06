import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFractalNoise3 } from "./createFractalNoise3";
import { createGradientNoise3 } from "./createGradientNoise3";

describe("createFractalNoise3", () => {
  const seed: string = "0123456789abcdef";

  test("reduces to the base gradient noise for one octave", () => {
    assert.equal(
      createFractalNoise3(seed, 1, 0.5)(0.25, 0.75, -1.5),
      createGradientNoise3(seed)(0.25, 0.75, -1.5),
    );
  });

  test("vanishes on lattice points and stays within [-1, 1]", () => {
    const noise: (x: number, y: number, z: number) => number =
      createFractalNoise3(seed, 3, 0.5);
    assert.equal(noise(2, -4, 7), 0);
    for (let i: number = 0; i < 32; ++i)
      assert.ok(Math.abs(noise(i * 0.37, i * -0.53, i * 0.11)) <= 1);
  });

  test("refuses a roughness outside (0, 1)", () => {
    assert.throws(() => createFractalNoise3(seed, 2, 0), /roughness/);
  });
});
