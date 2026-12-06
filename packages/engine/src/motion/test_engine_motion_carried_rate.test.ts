import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * `carriedRate` is the quintic Hermite basis of a unit initial velocity over a
 * duration `D`: `D (u - 6 u^3 + 8 u^4 - 3 u^5)` with `u = elapsed / D` clamped
 * into [0, 1].
 *
 * Scenarios:
 *
 * 1. Interior values at a fifth, a half and four fifths of the duration match
 *    the quintic at those rational times.
 * 2. The term is zero at both ends and outside them.
 * 3. Its peak is `PEAK = 16 / 81` durations at a third of the duration, higher
 *    than its neighbours a hundredth of the duration away.
 * 4. It leaves the cut at unit slope and arrives at zero slope; a one-sided
 *    difference over a microsecond differs from the slope by `6 (h / D)^2` at
 *    the start, far under the tolerance.
 * 5. Sampling a reader prepared with a duration of 0 or less throws.
 * 6. A long finite carry preserves a tiny elapsed time and the cubic taper
 *    one representable time before the end.
 * 7. An infinite carry extends the unit initial slope indefinitely.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the initial-velocity basis, its peak and endpoint slopes, deferred refusal, the long finite carry and the infinite limit.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares `prepareCarriedRate` once per duration and reads it at elapsed seconds. Samples test shape and peak, both slopes, refusal on sampling and the finite and infinite duration extremes.
 * @evidence contracts/development/testing.md#independent-expectations Evaluating the quintic at rational times gives the three interior constants and the peak 16D/81 at u = 1/3. One-sided slope errors are below 1e-9. At the long finite probes the starting linear term and the ending cubic term have relative errors below 1e-14. The infinite limit is elapsed seconds after the cut.
 */
export function test_engine_motion_carried_rate(): void {
  const read: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedRate(D);

  // 1. The interior.
  for (const [u, displacement] of [
    [1 / 5, 512 / 3125],
    [1 / 2, 5 / 32],
    [4 / 5, 68 / 3125],
  ] as const)
    TestValidator.predicate(
      `interior at ${u}`,
      nclose(read(u * D), D * displacement, ROUNDING),
    );

  // 2. Zero at the ends and outside.
  for (const elapsed of [-D, 0, D, 2 * D])
    TestValidator.predicate(
      `zero at ${elapsed} s`,
      nclose(read(elapsed), 0, ROUNDING),
    );

  // 3. The peak.
  const peak: number = read(D / 3);
  TestValidator.predicate(
    "the peak at a third",
    nclose(AutoMovieEngineMotionSampling.carriedRatePeak(), 16 / 81, 1e-15) &&
      nclose(peak, (D * 16) / 81, ROUNDING) &&
      read(D / 3 - D / 100) < peak &&
      read(D / 3 + D / 100) < peak,
  );

  // 4. The end slopes.
  TestValidator.predicate(
    "unit slope at the cut",
    nclose((read(H) - read(0)) / H, 1, 1e-9),
  );
  TestValidator.predicate(
    "zero slope at the end",
    nclose((read(D) - read(D - H)) / H, 0, 1e-9),
  );

  // 5. Refusals.
  for (const duration of [0, -1]) {
    const readInvalidDuration: (t: number) => number =
      AutoMovieEngineMotionSampling.prepareCarriedRate(duration);
    TestValidator.predicate(
      `sampling a duration of ${duration} is refused`,
      throwsError(() => readInvalidDuration(0.1), "needs a positive duration"),
    );
  }

  // 6. At the start t / D rounds to zero. The end's leading term is 4 D (1 - u)^3.
  const duration: number = 2 ** 1023;
  const readLong: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedRate(duration);
  const early: number = 2 ** -53;
  TestValidator.predicate(
    "the long carry keeps a tiny elapsed time",
    nclose(readLong(early) / early, 1, 1e-14),
  );
  TestValidator.predicate(
    "the long carry retains its taper one time step before the end",
    nclose(readLong(duration - 2 ** 970) / 2 ** 866, 1, 1e-14),
  );

  // 7. With no end, displacement grows at unit rate after the cut.
  const readUnbounded: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedRate(Infinity);
  TestValidator.predicate(
    "an infinite carry keeps its initial velocity",
    nclose(readUnbounded(-2), 0, 0) &&
      nclose(readUnbounded(0), 0, 0) &&
      nclose(readUnbounded(2), 2, ROUNDING) &&
      nclose(readUnbounded(8), 8, ROUNDING),
  );
}

/** The carried duration, seconds. */
const D: number = 0.4;

/** Rounding of the quintic's few products, seconds. */
const ROUNDING: number = 1e-12;

/** The difference step for the slopes, seconds. */
const H: number = 1e-6;
