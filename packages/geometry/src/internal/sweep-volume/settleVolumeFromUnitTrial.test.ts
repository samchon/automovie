import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { settleVolumeFromUnitTrial } from "./settleVolumeFromUnitTrial";

describe("settleVolumeFromUnitTrial", () => {
  test("takes the square-root guess when the volume is quadratic in the factor", () => {
    const trials: number[] = [];
    const { factor, kept } = settleVolumeFromUnitTrial(2, 8, (f: number): number => {
      trials.push(f);
      return 8 * f * f;
    }, 0);
    assert.ok(kept);
    // sqrt(2 / 8) reaches the target at once.
    assert.equal(factor, 0.5);
    assert.deepEqual(trials, [0.5]);
  });

  test("reaches a cubic volume's factor by secant steps", () => {
    const { factor, kept } = settleVolumeFromUnitTrial(8, 1, (f: number): number => f ** 3, 1e-6);
    assert.ok(kept);
    assert.ok(Math.abs(factor - 2) <= 1e-6, `${factor}`);
  });

  test("reaches a factor however small", () => {
    // The volume is the factor itself, so 1 / 1024 is kept by 1 / 1024.
    const target: number = 1 / 1024;
    const { factor } = settleVolumeFromUnitTrial(target, 1, (f: number): number => f, 1e-6);
    assert.ok(Math.abs(factor - target) <= 1e-6 * target, `${factor}`);
  });

  test("searches the bracket where the secant does not settle, and trials the returned factor last", () => {
    // Nearly flat up to 1.9 and steep past it: tanh passes 0 at 1.9, where the volume is 2.
    const volume = (f: number): number => 2 + Math.tanh(40 * (f - 1.9)) + f / 1000 - 0.0019;
    const trials: number[] = [];
    const { factor } = settleVolumeFromUnitTrial(2, volume(1), (f: number): number => {
      trials.push(f);
      return volume(f);
    }, 1e-6);
    assert.ok(Math.abs(volume(factor) - 2) <= 2e-6, `${factor}`);
    assert.equal(trials.at(-1), factor);
  });

  test("keeps the nearest volume where no factor reaches the target, and tries it last", () => {
    // 1 + f^2 stays above 1, so the nearest volume to 0.5 is 1.
    const trials: number[] = [];
    const found = settleVolumeFromUnitTrial(0.5, 2, (f: number): number => {
      trials.push(f);
      return 1 + f * f;
    }, 1e-6);
    assert.equal(found.kept, false);
    assert.equal(found.volume, 1 + found.factor ** 2);
    assert.ok(found.volume - 1 <= 1e-6, `${found.volume}`);
    assert.equal(trials.at(-1), found.factor);
    // The joints are not pinched for a gain within the tolerance of 5e-7.
    assert.ok(found.factor >= 2 ** -13, `${found.factor}`);
  });

  test("keeps the unit factor where the volume does not depend on it", () => {
    assert.deepEqual(settleVolumeFromUnitTrial(3, 2, (): number => 2, 1e-6), { factor: 1, volume: 2, kept: false });
  });
});
