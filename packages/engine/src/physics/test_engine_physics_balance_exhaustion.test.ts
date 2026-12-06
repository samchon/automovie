import {
  AutoMovieEnginePhysicalBalance,
  AutoMovieEnginePhysicalTracking,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/**
 * Exhausted support recovery withdraws default tracking, while an explicit
 * joint strength keeps its own effort.
 *
 * Policy duration: 0.25 s.
 *
 * Scenarios:
 *
 * 1. The first unrecoverable tick at 1 s opens the loss clock at 1.
 * 2. At 1.24 s the clock keeps its start and is not exhausted; at 1.25 s it is.
 * 3. A recoverable tick closes the clock; a failed landing exhausts at once.
 * 4. Tracking is withdrawn at strength 0 (also with a zero explicit joint
 *    strength) and kept with a positive joint strength 1 or a body strength of
 *    1e-9.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the unrecoverable tick clock, immediate failed-landing exhaustion and strength-dependent tracking withdrawal.
 * @evidence contracts/development/testing.md#behavioral-verification Advances the balance and tracking state at 1, 1.24 and 1.25 s, resets via recovery, and checks failed landing and explicit strengths.
 * @evidence contracts/development/testing.md#independent-expectations The declared 0.25 s loss duration exhausts at 1.25 s after onset at 1. Positive explicit joint and body strength retain effort, including a body strength of 1e-9.
 */
export function test_engine_physics_balance_exhaustion(): void {
  const duration: number = 0.25;
  TestValidator.equals(
    "opens",
    AutoMovieEnginePhysicalBalance.exhaustion({
      unrecoverable: true,
      time: 1,
      duration,
    }),
    { lostSince: 1, exhausted: false },
  );
  TestValidator.equals(
    "one tick before",
    AutoMovieEnginePhysicalBalance.exhaustion({
      unrecoverable: true,
      lostSince: 1,
      time: 1.24,
      duration,
    }),
    { lostSince: 1, exhausted: false },
  );
  TestValidator.equals(
    "at the duration",
    AutoMovieEnginePhysicalBalance.exhaustion({
      unrecoverable: true,
      lostSince: 1,
      time: 1.25,
      duration,
    }),
    { lostSince: 1, exhausted: true },
  );
  TestValidator.equals(
    "recovers",
    AutoMovieEnginePhysicalBalance.exhaustion({
      unrecoverable: false,
      lostSince: 1,
      time: 2,
      duration,
    }),
    { lostSince: undefined, exhausted: false },
  );
  TestValidator.equals(
    "failed landing",
    AutoMovieEnginePhysicalBalance.exhaustion({
      unrecoverable: false,
      failedLanding: true,
      time: 2,
      duration,
    }),
    { lostSince: undefined, exhausted: true },
  );
  TestValidator.equals(
    "withdrawal",
    [
      AutoMovieEnginePhysicalTracking.withdrawn({ strength: 0 }),
      AutoMovieEnginePhysicalTracking.withdrawn({
        strength: 0,
        jointStrength: { knee: 1 },
      }),
      AutoMovieEnginePhysicalTracking.withdrawn({
        strength: 0,
        jointStrength: { knee: 0 },
      }),
      AutoMovieEnginePhysicalTracking.withdrawn({ strength: 1e-9 }),
    ],
    [true, false, true, false],
  );
}
