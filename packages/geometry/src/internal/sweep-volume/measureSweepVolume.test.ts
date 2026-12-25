import { ulps } from "@automovie/config";
import type { IAutoMovieOrientedPlane, IAutoMovieSweep, IAutoMovieSweepSurface } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureSweepVolume } from "./measureSweepVolume";

/** A straight sweep along z of `length` metres with the given radius and scale. */
function straight(
  length: number,
  radius: (u: number) => number,
  scale: (u: number) => number,
): IAutoMovieSweepSurface {
  const surface: Pick<IAutoMovieSweepSurface, "sweep" | "profile" | "scale" | "frame"> = {
    sweep: { spine: { points: [0, length].map((z) => ({ x: 0, y: 0, z })) }, stations: [{ at: 0 }] } as unknown as IAutoMovieSweep,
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
  test("measures a cylinder as pi r^2 L, scaled by the square of its scale", () => {
    for (const scale of [1, 2]) {
      const { volume, difference } = measureSweepVolume(straight(3, (): number => 0.5, (): number => scale), 1e-3);
      const exact: number = 0.75 * Math.PI * scale ** 2;
      // Every grid meets a section that does not change. The first two have 14 additions at most.
      assert.ok(Math.abs(volume - exact) <= ulps(exact, 32), `${volume}`);
      assert.ok(difference <= ulps(exact, 32), `${difference}`);
    }
  });

  test("measures a cone's quadratic area to the deviation that it is asked for", () => {
    // pi times the integral of (1 + u)^2 is 7 pi / 3. The midpoint rule misses it by a share
    // of the square of its step, so twice the step misses four times as much.
    const exact: number = (7 / 3) * Math.PI;
    for (const deviation of [1e-2, 1e-4, 1e-6]) {
      const { volume, difference } = measureSweepVolume(straight(1, (u: number): number => 1 + u, (): number => 1), deviation);
      assert.ok(difference <= deviation * volume, `${difference}`);
      assert.ok(Math.abs(difference - 3 * (exact - volume)) <= ulps(exact, 4096), `${difference}`);
    }
  });
});
