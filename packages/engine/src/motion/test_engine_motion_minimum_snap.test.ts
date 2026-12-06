import { AutoMovieEngineMotionMinimumSnap } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Check minimum-snap trajectories in film seconds and their preparation errors.
 *
 * Scenarios:
 *
 * 1. A two-second move has the unique cubic with the given endpoint positions
 *    and velocities. Endpoint accelerations remain free.
 * 2. Seconds outside the keys clamp every component to the endpoint state.
 * 3. Free interior velocity and acceleration require continuity of the fourth
 *    through sixth derivatives. Free end jerk requires zero end snap.
 * 4. Fixing interior velocity and acceleration permits jumps in the fifth
 *    and sixth derivatives while preserving continuous snap.
 * 5. Out-of-order reads use the original keys after edits to the inputs and
 *    to an earlier output.
 * 6. Too few keys, a repeated or decreasing instant, and overflow in snap
 *    scaling each report the corresponding preparation error.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the derivative constraints, clock, replay and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares synthetic key sequences at the public entry and samples position through snap or checks the preparation error.
 * @evidence contracts/development/testing.md#independent-expectations The endpoint data determine the cubic. Integration by parts determines the derivative continuity and boundary conditions used to construct the piecewise septic. A span of 2^-300 seconds has a reciprocal fourth power beyond double precision.
 */
export function test_engine_motion_minimum_snap(): void {
  checkCubic();
  checkUnevenKeys();
  checkRefusals();
}

/** Check the zero-snap cubic and its clamped endpoint states. */
function checkCubic(): void {
  const curve: AutoMovieEngineMotionMinimumSnap.IPrepared = prepare([
    { time: 4, position: vector(0) },
    { time: 6, position: vector(2) },
  ]);
  TestValidator.predicate(
    "the trajectory retains the authored film interval",
    nclose(curve.start, 4, 0) && nclose(curve.end, 6, 0),
  );
  for (const t of [8, 5.5, 4, 4.5, 2, 6]) {
    const s: number = Math.max(0, Math.min(2, t - 4));
    check(t, curve.at(t), {
      position: vector(1.5 * s ** 2 - 0.5 * s ** 3),
      velocity: vector(3 * s - 1.5 * s ** 2),
      acceleration: vector(3 - 3 * s),
      jerk: vector(-3),
      snap: vector(0),
    });
  }
}

/** Check derivatives and replay for free and constrained interior keys. */
function checkUnevenKeys(): void {
  for (const constrained of [false, true]) {
    const polynomial: (s: number) => AutoMovieEngineMotionMinimumSnap.IState =
      preparePolynomial(constrained);
    const first: AutoMovieEngineMotionMinimumSnap.IState = polynomial(0);
    const middle: AutoMovieEngineMotionMinimumSnap.IState = polynomial(1);
    const last: AutoMovieEngineMotionMinimumSnap.IState = polynomial(3);
    const keys: AutoMovieEngineMotionMinimumSnap.IKey[] = [
      {
        time: 10,
        position: first.position,
        velocity: first.velocity,
        acceleration: first.acceleration,
      },
      {
        time: 11,
        position: middle.position,
        ...(constrained
          ? { velocity: middle.velocity, acceleration: middle.acceleration }
          : {}),
      },
      {
        time: 13,
        position: last.position,
        velocity: last.velocity,
        acceleration: last.acceleration,
      },
    ];
    const curve: AutoMovieEngineMotionMinimumSnap.IPrepared = prepare(keys);
    const firstRead: AutoMovieEngineMotionMinimumSnap.IState = curve.at(11);
    check(11, firstRead, middle);
    keys[1]!.time = 12;
    keys[1]!.position.x += 100;
    firstRead.position.x += 100;
    for (const t of [12.5, 13, 11, 10, 10.5, 11.5, 11, 12.5])
      check(t, curve.at(t), polynomial(t - 10));
  }
}

/** Check key-count, ordering and precision refusals. */
function checkRefusals(): void {
  const position: IAutoMovieVector3 = vector(0);
  const only: ReturnType<typeof AutoMovieEngineMotionMinimumSnap.prepare> =
    AutoMovieEngineMotionMinimumSnap.prepare([{ time: 1, position }]);
  TestValidator.predicate(
    "the key count gives its permitted minimum",
    !only.success &&
      only.type === "keys" &&
      only.axis === "keys" &&
      only.value === 1 &&
      only.feasible?.minimum === 2,
  );
  for (const time of [2, 1.5]) {
    const outOfOrder: ReturnType<
      typeof AutoMovieEngineMotionMinimumSnap.prepare
    > = AutoMovieEngineMotionMinimumSnap.prepare([
      { time: 1, position },
      { time: 2, position },
      { time, position },
    ]);
    TestValidator.predicate(
      "the first non-increasing film second identifies its key",
      !outOfOrder.success &&
        outOfOrder.type === "seconds" &&
        outOfOrder.axis === "keys[2].time" &&
        nclose(outOfOrder.value, time, 0) &&
        outOfOrder.feasible === null,
    );
  }
  const narrow: ReturnType<typeof AutoMovieEngineMotionMinimumSnap.prepare> =
    AutoMovieEngineMotionMinimumSnap.prepare([
      { time: 0, position },
      { time: 2 ** -300, position: vector(1) },
    ]);
  TestValidator.predicate(
    "an increasing but unrepresentably short span gives a precision refusal",
    !narrow.success &&
      narrow.type === "precision" &&
      narrow.axis === "keys[1].time" &&
      nclose(narrow.value, 2 ** -300, 0),
  );
}

/** Require a trajectory from the public kernel. */
function prepare(
  keys: readonly AutoMovieEngineMotionMinimumSnap.IKey[],
): AutoMovieEngineMotionMinimumSnap.IPrepared {
  const result: ReturnType<typeof AutoMovieEngineMotionMinimumSnap.prepare> =
    AutoMovieEngineMotionMinimumSnap.prepare(keys);
  if (!result.success) throw new Error(result.fix);
  return result.value;
}

/** Give each axis a different signed magnitude. */
function vector(value: number): IAutoMovieVector3 {
  return { x: value, y: -value / 2, z: 2 * value };
}

/** Evaluate a piecewise septic satisfying the stationary snap conditions. */
function preparePolynomial(
  constrained: boolean,
): (s: number) => AutoMovieEngineMotionMinimumSnap.IState {
  // Integration by parts leaves only key boundary terms: p'''' times a
  // jerk variation, p''''' times acceleration and p'''''' times velocity.
  // Truncated powers of degrees 5 and 6 change only the fixed interior
  // boundary terms. The degree-7 term cancels snap at s = 3 in both cases.
  const fifth: number = constrained ? 1 : 0;
  const sixth: number = fifth;
  const seventh: number = constrained ? -17 / 56 : -3 / 56;
  return (s: number): AutoMovieEngineMotionMinimumSnap.IState => {
    const d: number = Math.max(0, s - 1);
    return {
      position: vector(
        s ** 5 + fifth * d ** 5 + sixth * d ** 6 + seventh * d ** 7,
      ),
      velocity: vector(
        5 * s ** 4 +
          5 * fifth * d ** 4 +
          6 * sixth * d ** 5 +
          7 * seventh * d ** 6,
      ),
      acceleration: vector(
        20 * s ** 3 +
          20 * fifth * d ** 3 +
          30 * sixth * d ** 4 +
          42 * seventh * d ** 5,
      ),
      jerk: vector(
        60 * s ** 2 +
          60 * fifth * d ** 2 +
          120 * sixth * d ** 3 +
          210 * seventh * d ** 4,
      ),
      snap: vector(
        120 * s +
          120 * fifth * d +
          360 * sixth * d ** 2 +
          840 * seventh * d ** 3,
      ),
    };
  };
}

/** Compare the position and every derivative to the independent polynomial. */
function check(
  t: number,
  actual: AutoMovieEngineMotionMinimumSnap.IState,
  expected: AutoMovieEngineMotionMinimumSnap.IState,
): void {
  for (const key of [
    "position",
    "velocity",
    "acceleration",
    "jerk",
    "snap",
  ] as const)
    TestValidator.predicate(
      `${key} at ${t} seconds agrees with the closed form`,
      vclose(actual[key], expected[key], 1e-8),
    );
}
