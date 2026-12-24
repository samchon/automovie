import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieOrientedPlane,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import { measureSweepVolume } from "./measureSweepVolume";

/** A straight sweep along z of `length` metres with the given radius and scale. */
function straight(
  length: number,
  radius: (u: number) => number,
  scale: (u: number) => number,
): IAutoMovieSweepSurface {
  const surface: Pick<IAutoMovieSweepSurface, "profile" | "scale" | "frame"> =
    {
      profile: (u: number): number => radius(u),
      scale,
      frame: (u: number): IAutoMovieOrientedPlane => ({
        origin: { x: 0, y: 0, z: length * u },
        x: { x: 1, y: 0, z: 0 },
        y: { x: 0, y: 1, z: 0 },
        normal: { x: 0, y: 0, z: 1 },
      }),
    };
  return surface as IAutoMovieSweepSurface;
}

describe("measureSweepVolume", () => {
  test("measures a cylinder as pi r^2 L", () => {
    const { volume, difference } = measureSweepVolume(
      straight(3, (): number => 0.5, (): number => 1),
    );
    assert.ok(Math.abs(volume - 0.75 * Math.PI) <= 1e-12, `${volume}`);
    // Every grid meets a section that does not change.
    assert.ok(difference <= 1e-12, `${difference}`);
  });

  test("scales the section area by the square of the scale", () => {
    const { volume } = measureSweepVolume(
      straight(3, (): number => 0.5, (): number => 2),
    );
    assert.ok(Math.abs(volume - 3 * Math.PI) <= 1e-12, `${volume}`);
  });

  test("integrates a cone's quadratic area by the midpoint rule over 400 steps", () => {
    // pi * integral of (1 + u)^2 is 7 pi / 3; the midpoint rule with step h
    // misses a quadratic by exactly h^2 / 24 * (f'(1) - f'(0)) = 2 h^2 / 24.
    const h: number = 1 / 400;
    const { volume, difference } = measureSweepVolume(
      straight(1, (u: number): number => 1 + u, (): number => 1),
    );
    const expected: number = Math.PI * (7 / 3 - (2 * h * h) / 24);
    assert.ok(Math.abs(volume - expected) <= 1e-12, `${volume} vs ${expected}`);
    // Twice the step misses four times as much, so both differ by three times the error of the finer one.
    assert.ok(Math.abs(difference - 3 * (Math.PI * 7 / 3 - expected)) <= 1e-12, `${difference}`);
  });
});
