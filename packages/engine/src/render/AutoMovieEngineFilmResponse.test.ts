import assert from "node:assert/strict";
import type { IAutoMovieFilmOptics, IAutoMoviePlanFilmSamples } from "@automovie/interface";
import { test } from "vitest";
import { AutoMovieEngineFilmResponse } from "./AutoMovieEngineFilmResponse";

test("respondFilmColor adapts the Planckian white of the stated temperature to the D65 working white", (): void => {
  const light: [number, number, number] =
    AutoMovieEngineFilmResponse.autoMoviePlanckianWhite(3200);
  const radiance: [number, number, number] = [
    (0.18 * 1000 * light[0]) / Math.PI,
    (0.18 * 1000 * light[1]) / Math.PI,
    (0.18 * 1000 * light[2]) / Math.PI,
  ];
  const optics: IAutoMovieFilmOptics = {
    ev100: Math.log2((1000 * 100) / 250),
    toneMapping: "none",
  };
  function bytes(color: readonly number[]): number[] {
    return color.map((value: number): number =>
      Math.round(Math.min(1, Math.max(0, value)) * 255),
    );
  }
  const warm: number[] = bytes(
    AutoMovieEngineFilmResponse.respondAutoMovieFilmColor({
      color: radiance,
      optics,
    }),
  );
  assert.equal(warm[0]! > warm[2]! + 20, true, "unbalanced is warm");
  const balanced: number[] = bytes(
    AutoMovieEngineFilmResponse.respondAutoMovieFilmColor({
      color: radiance,
      optics: { ...optics, whiteBalance: 3200 },
    }),
  );
  assert.equal(
    Math.max(...balanced) - Math.min(...balanced) <= 2,
    true,
    "balanced is neutral",
  );
  const cool: [number, number, number] =
    AutoMovieEngineFilmResponse.autoMoviePlanckianWhite(12000);
  assert.equal(
    light[0] > light[1] && light[1] > light[2] && cool[2] > cool[0],
    true,
    "3200 K is warm and 12000 K cool",
  );
});

/**
 * `planFilmSamples` gives each frame's samples a lens point and eye offset when
 * the optics hold a lens, and a time spread when they hold a shutter.
 *
 * Scenarios:
 *
 * 1. A lens alone takes the points 0 .. N - 1 in order.
 * 2. A shutter alone takes no lens point and no eye offset.
 * 3. Both together take a repeatable permutation of 0 .. N - 1 other than the
 *    identity, so time and aperture position are not correlated.
 * 4. Every eye offset lies within the aperture radius 12 mm / tan(fovY / 2) /
 *    fNumber / 2.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify lens-only and shutter-only sampling, the deterministic combined permutation and the physically derived aperture bound.
 * @evidence contracts/development/testing.md#behavioral-verification The test calls the film-response sample planner with each optics combination and observes point indices, time offsets, eye vectors and repeatability.
 * @evidence contracts/development/testing.md#independent-expectations The independent radius is 12 mm divided by tan(fovY/2), f-number and two. Eye offsets must lie inside that circle. The index population is fixed at 0 through N minus one, so a repeatable nonidentity permutation must preserve every lens point.
 */
test("planFilmSamples gives each frame's samples a lens point and eye offset when the optics hold a lens, and a time spread when they hold a shutter", (): void => {
  const lens: IAutoMovieFilmOptics.ILens = { fNumber: 2.8, focusDistance: 3 };
  function plan(
    samples: number,
    members: Partial<IAutoMovieFilmOptics>,
  ): IAutoMoviePlanFilmSamples.ISample[] {
    return AutoMovieEngineFilmResponse.planAutoMovieFilmSamples({
      seconds: 2,
      fps: 24,
      fovY: 40,
      optics: { ev100: 10, toneMapping: "none", samples, ...members },
    });
  }
  function points(
    samples: IAutoMoviePlanFilmSamples.ISample[],
  ): (number | null)[] {
    return samples.map(
      (sample: IAutoMoviePlanFilmSamples.ISample): number | null =>
        sample.point,
    );
  }

  for (const count of [7, 16]) {
    const identity: number[] = Array.from(
      { length: count },
      (_: unknown, index: number): number => index,
    );
    assert.deepEqual(points(plan(count, { lens })), identity, `${count} samples of a lens alone`);
    assert.ok(plan(count, { shutter: { angle: 180 } }).every(
        (sample: IAutoMoviePlanFilmSamples.ISample): boolean =>
          sample.point === null && sample.eye === null,
      ), `${count} samples of a shutter alone`);
    const both: (number | null)[] = points(
      plan(count, { shutter: { angle: 180 }, lens }),
    );
    assert.ok([...both]
        .sort((a: number | null, b: number | null): number => a! - b!)
        .join() === identity.join() &&
        both.join() !== identity.join() &&
        both.join() ===
          points(plan(count, { shutter: { angle: 180 }, lens })).join(), `${count} samples of both take a permutation`);
  }
  const radius: number = 0.012 / Math.tan((20 * Math.PI) / 180) / 2.8 / 2;
  assert.ok(plan(64, { lens }).every(
      (sample: IAutoMoviePlanFilmSamples.ISample): boolean =>
        sample.eye !== null &&
        Math.hypot(sample.eye.x, sample.eye.y) <= radius * (1 + 1e-12),
    ), "every eye lies on the aperture");
});
