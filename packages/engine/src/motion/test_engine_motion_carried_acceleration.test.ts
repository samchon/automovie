import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * `carriedAcceleration` is the quintic Hermite basis of a unit initial
 * acceleration over a duration `D`: `D^2 u^2 (1 - u)^3 / 2` with `u = elapsed /
 * D` clamped into [0, 1], zero value and slope and unit acceleration at the
 * start, zero value, slope and acceleration at the end.
 *
 * Scenarios:
 *
 * 1. Interior values at a fifth, a half and four fifths of the duration match
 *    the quintic at those rational times.
 * 2. The term is zero at both ends and outside them.
 * 3. Its peak is `PEAK = 54 / 3125` squared durations at two fifths of the
 *    duration, higher than its neighbours a hundredth away.
 * 4. Near the cut, `2 f(h) / h^2` approximates the initial acceleration of 1
 *    within `4 h / D`. The quotient `f(h) / h` approximates zero slope within `h`.
 * 5. Sampling a reader prepared with a duration of 0 or less throws.
 * 6. A long finite carry gives finite displacement near the cut and at its
 *    midpoint, and zero at and after the end.
 * 7. An infinite carry extends the unit initial acceleration indefinitely.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the unit-acceleration basis, its interior and out-of-window values, the peak, its initial derivatives, deferred refusal, the long finite carry and the infinite limit.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares `prepareCarriedAcceleration` once per duration. Samples across the curve and around the peak, checks the peak helper and refusal on sampling, and exercises the finite and infinite duration extremes.
 * @evidence contracts/development/testing.md#independent-expectations Evaluating the quintic at rational times gives the three interior constants and the peak 54D²/3125 at u = 2/5. The small-time ratios approach unit acceleration and zero slope. The long finite midpoint is D²/64, while its early read is within 1e-12 of the infinite limit, t²/2.
 */
export function test_engine_motion_carried_acceleration(): void {
  const read: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedAcceleration(D);

  // 1. The interior.
  for (const [u, displacement] of [
    [1 / 5, 32 / 3125],
    [1 / 2, 1 / 64],
    [4 / 5, 8 / 3125],
  ] as const)
    TestValidator.predicate(
      `interior at ${u}`,
      nclose(read(u * D), D * D * displacement, ROUNDING),
    );

  // 2. Zero at the ends and outside.
  for (const elapsed of [-D, 0, D, 2 * D])
    TestValidator.predicate(
      `zero at ${elapsed} s`,
      nclose(read(elapsed), 0, ROUNDING),
    );

  // 3. The peak.
  const peak: number = read((2 * D) / 5);
  TestValidator.predicate(
    "the peak at two fifths",
    nclose(
      AutoMovieEngineMotionSampling.carriedAccelerationPeak(),
      54 / 3125,
      1e-15,
    ) &&
      nclose(peak, (D * D * 54) / 3125, ROUNDING) &&
      read((2 * D) / 5 - D / 100) < peak &&
      read((2 * D) / 5 + D / 100) < peak,
  );

  // 4. The start's acceleration and slope.
  const near: number = read(H);
  TestValidator.predicate(
    "unit acceleration and zero slope at the cut",
    nclose((2 * near) / (H * H), 1, (4 * H) / D) && nclose(near / H, 0, H),
  );

  // 5. Refusals.
  for (const duration of [0, -1]) {
    const readInvalidDuration: (t: number) => number =
      AutoMovieEngineMotionSampling.prepareCarriedAcceleration(duration);
    TestValidator.predicate(
      `sampling a duration of ${duration} is refused`,
      throwsError(() => readInvalidDuration(0.1), "needs a positive duration"),
    );
  }

  // 6. Both squared duration and squared midpoint exceed the number range.
  const duration: number = 2 ** 513;
  const readLong: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedAcceleration(duration);
  TestValidator.predicate(
    "the long carry keeps finite displacement near the cut",
    nclose(readLong(2), 2, ROUNDING),
  );
  TestValidator.predicate(
    "the long carry keeps finite displacement at the midpoint",
    nclose(readLong(duration / 2) / 2 ** 1020, 1, 1e-14),
  );
  TestValidator.predicate(
    "the long carry reaches exact zero at and after the end",
    nclose(readLong(duration), 0, 0) && nclose(readLong(Infinity), 0, 0),
  );

  // 7. With no end, displacement grows at unit acceleration after the cut.
  const readUnbounded: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedAcceleration(Infinity);
  TestValidator.predicate(
    "an infinite carry keeps its initial acceleration",
    nclose(readUnbounded(-2), 0, 0) &&
      nclose(readUnbounded(0), 0, 0) &&
      nclose(readUnbounded(2), 2, ROUNDING) &&
      nclose(readUnbounded(8), 32, ROUNDING),
  );
}

/** The carried duration, seconds. */
const D: number = 0.4;

/** Rounding of the quintic's few products, seconds squared. */
const ROUNDING: number = 1e-12;

/** The difference step for the derivatives, seconds. */
const H: number = 1e-6;
