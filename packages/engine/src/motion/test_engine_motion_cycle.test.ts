import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionTrajectory,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Prepared cycles count turns and locate events on their source clock.
 *
 * Scenarios:
 *
 * 1. A 2 Hz cycle from 1 s with offset 0.25 makes 0.25 + 2 (t - 1) turns until its
 *    end at 4 s, then holds; its phase, count, period and `when` follow.
 * 2. On a trapezoid profile (rest to rest, 2 m/s^2 up, 3 m/s^2 down, capped at 4
 *    m/s over 20 m) with one stride row of 1.6 m, the turns are the distance
 *    over 1.6 m at every second.
 * 3. With stride rows 1 m at 0 m/s and 3 m at 4 m/s, `L = 1 + v / 2`, the turns
 *    match the logarithmic integral `(1/a)[(v1 - v0)/c - (L0/c^2) ln((L0 + c
 *    v1)/(L0 + c v0))]` phase by phase.
 * 4. A slope of 1e-12 m per m/s agrees with the constant stride to 1e-9 turns, so
 *    the closed form does not cancel as the slope vanishes.
 * 5. A three-row table is continuous at its middle row while accelerating or
 *    braking, the period is `L(v) / v`, and `when` inverts `turns` to 1e-9 s.
 * 6. A caller's turns give the same phase and count. Reverse reads agree.
 * 7. Invalid frequency, window and stride rows fail during preparation.
 * 8. An empty or held profile preserves its offset and turn limit. A rounded
 *    triangular peak and a trailing hold preserve their first arrival.
 * 9. A moving distance cycle publishes its outgoing period separately from the
 *    half-open window. An empty or stopped profile has no outgoing cadence.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Builds time, distance and caller cycles through the public owner over real speed profiles and reads turns, phase, count, period and `when`; a wrong integral, a cancellation at small slopes, a jump at a table row, a broken inverse or an order-dependent read is caught.
 * @evidence contracts/development/testing.md#independent-expectations Constant strides give distance over stride exactly; the affine case uses the textbook logarithmic antiderivative evaluated directly at well-conditioned slopes, independent of the code's cancellation-free form; continuity and inversion are properties of any correct clock.
 * @evidence contracts/development/common.md#meaningful-documentation Names the clocks, profiles and tables and the closed form each is checked against.
 */
export function test_engine_motion_cycle(): void {
  const findings: string[] = [];
  function close(a: number, b: number, eps: number, what: string): void {
    if (!nclose(a, b, eps)) findings.push(`${what}: ${a}, not ${b}`);
  }

  // 1. A time cycle.
  const flap: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.prepareFromTime({
      name: "flap",
      start: 1,
      end: 4,
      frequency: 2,
      offset: 0.25,
    });
  close(flap.turns(0), 0.25, 0, "time cycle before its start");
  close(flap.turns(2.3), 0.25 + 2 * 1.3, 1e-15, "time cycle turns");
  close(flap.phase(2.3), 0.85, 1e-12, "time cycle phase");
  close(flap.count(2.3), 2, 0, "time cycle count");
  close(flap.turns(9), 6.25, 0, "time cycle holds after its end");
  close(flap.period(2), 0.5, 0, "time cycle period");
  TestValidator.predicate(
    "a time cycle turns only on its half-open window",
    flap.period(0.9) === Infinity &&
      flap.period(1) === 0.5 &&
      flap.period(4) === Infinity &&
      flap.when(0.25) === 1 &&
      flap.when(6.25) === 4,
  );
  close(flap.when(3.25), 2.5, 1e-15, "time cycle inverse");
  if (flap.when(7) !== Infinity) findings.push("unreached turns have a second");

  // 2. A constant stride on a trapezoid.
  const profile: IAutoMovieSpeedProfile.IProfile =
    AutoMovieEngineMotionTrajectory.speedProfile({
      start: 0.5,
      speed: 0,
      acceleration: 2,
      deceleration: 3,
      stretches: [{ kind: "distance", length: 20, speed: 0, cap: 4 }],
    });
  const steady: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.prepareFromDistance({
      name: "stride",
      profile,
      strides: [{ speed: 1, length: 1.6 }],
    });
  const cruise: number = 10 / 3;
  for (const t of [0.75, 2.5, 3.5, 2.5 + cruise, 6.5, profile.end + 1]) {
    const elapsed: number = t - 0.5;
    const braking: number = Math.min(4 / 3, Math.max(0, elapsed - 2 - cruise));
    const distance: number =
      Math.min(2, elapsed) ** 2 +
      4 * Math.min(cruise, Math.max(0, elapsed - 2)) +
      4 * braking -
      1.5 * braking ** 2;
    close(steady.turns(t), distance / 1.6, 1e-12, `constant stride at ${t}`);
  }

  // 3. An affine stride against the logarithmic antiderivative.
  const affine: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.prepareFromDistance({
      name: "stride",
      profile,
      strides: [
        { speed: 0, length: 1 },
        { speed: 4, length: 3 },
      ],
    });
  function logarithmic(v0: number, v1: number, a: number): number {
    const L0: number = 1;
    const c: number = 0.5;
    return (
      ((v1 - v0) / c -
        (L0 / (c * c)) * Math.log((L0 + c * v1) / (L0 + c * v0))) /
      a
    );
  }
  const rise: number = logarithmic(0, 4, 2);
  const level: number = (4 * cruise) / 3;
  close(affine.turns(2.5), rise, 1e-12, "affine accelerating stride");
  close(affine.turns(2.5 + cruise), rise + level, 1e-12, "affine cruise");
  close(
    affine.turns(2.5 + cruise + 4 / 3),
    rise + level + logarithmic(4, 0, -3),
    1e-12,
    "affine braking stride",
  );

  // 4. A vanishing slope.
  const nearly: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.prepareFromDistance({
      name: "stride",
      profile,
      strides: [
        { speed: 0, length: 1.6 },
        { speed: 1, length: 1.6 + 1e-12 },
      ],
    });
  const atFirstSecond: number = 0.25 / 1.6;
  close(nearly.turns(1), atFirstSecond, 1e-12, "vanishing slope");

  // 5. A three-row table: continuity, period and inverse.
  const table: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.prepareFromDistance({
      name: "stride",
      profile,
      strides: [
        { speed: 0.5, length: 0.8 },
        { speed: 2, length: 1.5 },
        { speed: 3.5, length: 3 },
      ],
      offset: 0.5,
    });
  // Speed reaches 2 m/s one second after departure and 2/3 s before stopping.
  for (const crossing of [0.5 + 1, profile.end - 2 / 3]) {
    const left: number = table.turns(crossing - 1e-9);
    const right: number = table.turns(crossing + 1e-9);
    if (!(right >= left) || right - left > 2e-9 * (2 / 1.5) * 1.01)
      findings.push(`the table jumps at its middle row: ${left} to ${right}`);
    close(table.period(crossing), 1.5 / 2, 1e-12, "period at the middle row");
    close(
      table.when(table.turns(crossing)),
      crossing,
      1e-9,
      "inverse at the middle row",
    );
  }
  if (table.period(0.5) !== Infinity)
    findings.push("a stride at rest has a period");
  // Before the first row the stride is 0.8 m, and acceleration is 2 m/s².
  close(table.when(0.5 + 0.2 ** 2 / 0.8), 0.7, 1e-12, "inverse below table");
  close(table.count(profile.end), 8, 0, "count");

  // 6. Caller turns.
  const crank: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.prepareFromTurns({
      name: "crank",
      offset: 0.75,
      turns: (t: number): number => 0.75 + Math.max(0, t) * 1.5,
      period: (): number => 1 / 1.5,
      when: (turns: number): number => Math.max(0, turns - 0.75) / 1.5,
    });
  close(crank.phase(1), 0.25, 1e-15, "caller phase");
  close(crank.count(1), 2, 0, "caller count");
  close(crank.count(0), 0, 0, "caller count at start");

  // 7. Determinism and refusals.
  const times: number[] = [3.1, 0.7, 5.5, 1.9, 2.4];
  const initial: number[] = times.map(table.turns);
  TestValidator.predicate(
    "distance cycles read bit for bit in any order",
    [...times]
      .reverse()
      .every((t: number, i: number): boolean =>
        Object.is(table.turns(t), initial[initial.length - 1 - i]),
      ),
  );
  TestValidator.predicate(
    "invalid time cycle inputs fail during preparation",
    throwsError(
      () =>
        AutoMovieEngineMotionCycle.prepareFromTime({
          name: "x",
          start: 0,
          frequency: 0,
        }),
      "frequency 0",
    ) &&
      throwsError(
        () =>
          AutoMovieEngineMotionCycle.prepareFromTime({
            name: "x",
            start: 1,
            end: 1,
            frequency: 2,
          }),
        "does not follow the start",
      ),
  );
  const bad: ReadonlyArray<{
    strides: readonly IAutoMovieMotionCycle.IStride[];
    message: string;
  }> = [
    { strides: [], message: "stride table is empty" },
    { strides: [{ speed: -1, length: 2 }], message: "speed of at least 0" },
    { strides: [{ speed: 1, length: 0 }], message: "positive length" },
    {
      strides: [
        { speed: 2, length: 1 },
        { speed: 1, length: 1 },
      ],
      message: "row 1's speed does not increase",
    },
  ];
  for (const { strides, message } of bad)
    TestValidator.predicate(
      message,
      throwsError(
        () =>
          AutoMovieEngineMotionCycle.prepareFromDistance({
            name: "x",
            profile,
            strides,
          }),
        message,
      ),
    );

  const triangle: IAutoMovieSpeedProfile.IProfile =
    AutoMovieEngineMotionTrajectory.speedProfile({
      start: 0,
      speed: 0,
      acceleration: 2,
      deceleration: 2,
      stretches: [{ kind: "distance", length: 1, speed: 0, cap: 2 }],
    });
  const peak: number = triangle.phases[0]!.end;
  const triangleClock: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.prepareFromDistance({
      name: "triangle",
      profile: triangle,
      strides: [{ speed: 0, length: 1.6 }],
    });
  const midpointTurns: number = 0.5 / 1.6;
  close(triangleClock.turns(peak), midpointTurns, 1e-12, "triangle peak turns");
  close(
    triangleClock.when(midpointTurns),
    Math.SQRT1_2,
    1e-12,
    "triangle peak time",
  );

  const held: IAutoMovieMotionCycle.IPlannedDistance =
    AutoMovieEngineMotionCycle.prepareFromDistance({
      name: "held",
      profile: AutoMovieEngineMotionTrajectory.speedProfile({
        start: 2,
        speed: 1,
        deceleration: 1,
        stretches: [
          { kind: "seconds", duration: 2, speed: 0 },
          { kind: "seconds", duration: 1, speed: 0 },
        ],
      }),
      strides: [{ speed: 0, length: 5 }],
      offset: 0.9,
    });
  close(held.turns(5), 1.1, 1e-15, "trailing hold turns");
  close(held.when(1.1), 4, 0, "first arrival at the trailing hold");
  TestValidator.equals(
    "a stopped profile has no outgoing cadence",
    held.periodAtEnd(),
    Infinity,
  );
  const moving: IAutoMovieMotionCycle.IPlannedDistance =
    AutoMovieEngineMotionCycle.prepareFromDistance({
      name: "moving",
      profile: AutoMovieEngineMotionTrajectory.speedProfile({
        start: 2,
        speed: 1,
        stretches: [{ kind: "seconds", duration: 1, speed: 1 }],
      }),
      strides: [{ speed: 0, length: 5 }],
    });
  TestValidator.predicate(
    "cycle periods stop at the window end even with a nonzero terminal speed",
    moving.period(2.5) === 5 &&
      moving.period(3) === Infinity &&
      moving.period(4) === Infinity &&
      moving.turns(4) === 0.2 &&
      moving.periodAtEnd() === 5,
  );
  const empty: IAutoMovieMotionCycle.IPlannedDistance =
    AutoMovieEngineMotionCycle.prepareFromDistance({
      name: "empty",
      profile: AutoMovieEngineMotionTrajectory.speedProfile({
        start: 2,
        speed: 1,
        stretches: [],
      }),
      strides: [{ speed: 0, length: 5 }],
      offset: 0.9,
    });
  TestValidator.predicate(
    "an empty profile holds even with a nonzero profile speed",
    empty.turns(3) === 0.9 &&
      empty.period(2) === Infinity &&
      empty.periodAtEnd() === Infinity &&
      empty.when(0.9) === 2 &&
      empty.when(1) === Infinity,
  );

  TestValidator.equals("cycles match their closed forms", findings, []);
}
