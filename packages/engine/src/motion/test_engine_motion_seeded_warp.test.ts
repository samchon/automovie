import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineRandom,
} from "@automovie/engine";
import type {
  IAutoMovieRandom,
  IAutoMovieTransform,
  IAutoMovieWarpRoot,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Seeded noise binds its spectrum once, and a root warp reads local seconds.
 *
 * Scenarios:
 *
 * 1. A stream draws i / 8 at index i over 1.25 s at 2 Hz. The eight draws
 *    happen in preparation. At ratios ¼ and ¾, the value is `128 u⁴ (1 − u)⁴ Σ
 *    sin π (f_k u + φ_k)` with (f, φ) = (1.5, 0.25), (2.375, 0.75), (3.25,
 *    1.25), (4.125, 1.75). One term carries `256
 *    u⁴ (1 − u)⁴`.
 * 2. A duration, frequency or term count that is not positive is refused.
 * 3. Four seeds give four distinct values within ±2, a seed repeats exactly, and
 *    the noise is zero at both ends.
 * 4. A warp of (0.3, 0, −0.2) and 30 degrees over 0.5 to 1.5 s: at its end the
 *    root is at (1.3, 0, 1.8) turned 30 degrees, before it unchanged, after it
 *    held, still at both ends; an empty window is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the prepared spectrum, seed replay, refused inputs and the held root warp.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the noise evaluator with an indexed recording stream, then four seeded streams, and samples the public root warp at and near its boundaries. It checks zero width and invalid spectrum inputs separately.
 * @evidence contracts/development/testing.md#independent-expectations Draw i/8 fixes the four analytic phase and frequency pairs, and the quartic window gives literal expectations at 1/4 and 3/4. The warp adds (0.3, 0, -0.2) to (1, 0, 2) and turns the root 30 degrees. Its minimum-jerk endpoints bound movement near the interval ends.
 */
export function test_engine_motion_seeded_warp(): void {
  // 1. The spectrum.
  const draws: number[] = [];
  const stream: IAutoMovieRandom = {
    ...AutoMovieEngineRandom.createRandom(
      AutoMovieEngineRandom.deriveSeed("spectrum"),
    ),
    float(i: number): number {
      draws.push(i);
      return i / 8;
    },
  };
  const reader: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(stream, 1.25, 2);
  const preparedDraws: number = draws.length;
  const quiet: boolean = [-1, 0, 1, 2].every(
    (ratio: number): boolean => reader(ratio) === 0,
  );
  const terms: readonly (readonly [number, number])[] = [
    [1.5, 0.25],
    [2.375, 0.75],
    [3.25, 1.25],
    [4.125, 1.75],
  ];
  TestValidator.predicate(
    "four indexed frequencies under a quartic window, drawn once",
    quiet &&
      preparedDraws === 8 &&
      [0.25, 0.75, 0.25].every((u: number): boolean =>
        nclose(
          reader(u),
          128 *
            u ** 4 *
            (1 - u) ** 4 *
            terms.reduce(
              (sum: number, [f, phase]: readonly [number, number]): number =>
                sum + Math.sin(Math.PI * (f * u + phase)),
              0,
            ),
          ROUNDING,
        ),
      ) &&
      draws.join() === "0,1,2,3,4,5,6,7",
  );
  const single: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(stream, 1.25, 2, 1);
  TestValidator.predicate(
    "one term uses the unscaled quartic window",
    nclose(
      single(0.25),
      256 * 0.25 ** 4 * 0.75 ** 4 * Math.sin(Math.PI * (1.5 * 0.25 + 0.25)),
      ROUNDING,
    ) && draws.join() === "0,1,2,3,4,5,6,7,0,1",
  );

  // 2. Refusals.
  const bad: readonly (readonly [number, number, number])[] = [
    [0, 2, 4],
    [1, -2, 4],
    [1, 2, 0],
  ];
  TestValidator.predicate(
    "an invalid spectrum is refused",
    bad.every(
      ([duration, frequency, count]: readonly [
        number,
        number,
        number,
      ]): boolean =>
        throwsError(
          () =>
            AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
              stream,
              duration,
              frequency,
              count,
            ),
          "positive duration, frequency and term count",
        ),
    ),
  );

  // 3. Seeds.
  function prepare(seed: string): (ratio: number) => number {
    return AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
      AutoMovieEngineRandom.createRandom(
        AutoMovieEngineRandom.deriveSeed(seed, "walker", "walk", "tempo"),
      ),
      0.8,
      3,
    );
  }
  const replay: (ratio: number) => number = prepare("a");
  const samples: number[] = ["a", "b", "c", "d"]
    .map((seed: string): number => prepare(seed)(0.5))
    .sort((a: number, b: number): number => a - b);
  const first: number = replay(0.5);
  TestValidator.predicate(
    "bounded, distinct, repeatable and zero at the ends",
    samples.every(
      (v: number, i: number): boolean =>
        Math.abs(v) <= 2 && (i === 0 || v > samples[i - 1]!),
    ) &&
      replay(0) === 0 &&
      replay(1) === 0 &&
      Object.is(replay(0.5), first) &&
      Object.is(prepare("a")(0.5), first),
  );

  // 4. A root warp.
  const root: IAutoMovieTransform = {
    translation: { x: 1, y: 0, z: 2 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const warp: IAutoMovieWarpRoot.IWarp = {
    translation: { x: 0.3, y: 0, z: -0.2 },
    yaw: 30,
    start: 0.5,
    end: 1.5,
  };
  const apply: ReturnType<
    typeof AutoMovieEngineMotionTrajectory.prepareWarpRoot
  > = AutoMovieEngineMotionTrajectory.prepareWarpRoot(warp);
  const moved = (t: number): IAutoMovieTransform => apply(root, t);
  const end: IAutoMovieTransform = moved(warp.end);
  const h: number = 1e-5;
  TestValidator.predicate(
    "a rigid shift and turn, still at the window's ends",
    nclose(end.translation.x, 1.3, ROUNDING) &&
      nclose(end.translation.z, 1.8, ROUNDING) &&
      nclose(2 * Math.asin(end.rotation.y), Math.PI / 6, ROUNDING) &&
      moved(0).translation.x === 1 &&
      moved(3).translation.x === end.translation.x &&
      Math.abs(moved(warp.start + h).translation.x - 1) / h < 1e-6 &&
      Math.abs(moved(warp.end - h).translation.x - end.translation.x) / h <
        1e-6 &&
      throwsError(
        (): IAutoMovieTransform =>
          AutoMovieEngineMotionTrajectory.prepareWarpRoot({
            ...warp,
            end: warp.start,
          })(root, 1),
        "root warp window moves forward",
      ),
  );
}

/** Rounding of a few sines and products. */
const ROUNDING: number = 1e-12;
