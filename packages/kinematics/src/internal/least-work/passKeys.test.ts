import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsKeyPassing } from "../../services/AutoMovieKinematicsKeyPassing";
import { watchHost } from "../test/watchHost";

const near = (value: number, wanted: number): void =>
  assert.ok(Math.abs(value - wanted) < 1e-6, `${value} for ${wanted}`);

const PLAIN = {
  seconds: null, speed: null, acceleration: 2, braking: 2, jerk: null, tolerance: 1e-6,
} as const;

describe("The rates at which keys are passed", (): void => {
  test("a number goes through a key that lies on its way and rests where it turns back or ends", (): void => {
    for (const side of [1, -1]) {
      const [first, inner, turn, last] = AutoMovieKinematicsKeyPassing.rates({
        ...PLAIN, ways: [side, 3 * side, -side], stated: [null, null, null, null],
      });
      near(inner!, 2 * side);
      assert.deepEqual([first, turn, last], [0, 0, 0]);
    }
  });

  test("a limit, a stated rate and a later stop hold it back", (): void => {
    const rates = (props: Partial<AutoMovieKinematicsKeyPassing.IProps>): readonly number[] =>
      AutoMovieKinematicsKeyPassing.rates({ ...PLAIN, ways: [4, 1], stated: [null, null, null], ...props });
    near(rates({})[1]!, 2);
    near(rates({ speed: 1 })[1]!, 1);
    near(rates({ stated: [null, 0.5, null] })[1]!, 0.5);
    assert.ok(rates({ jerk: 8 })[1]! < 2);
    near(rates({ acceleration: null })[1]!, 0);
  });

  test("more time than it needs slows it down as a whole", (): void => {
    const rates = (seconds: readonly number[]): number =>
      AutoMovieKinematicsKeyPassing.rates({ ...PLAIN, seconds, ways: [1, 1], stated: [null, null, null] })[1]!;
    near(rates([1, 1]), 2);
    near(rates([2, 2]), 1);
    // The first way has no time to spare. Its time bends as the square there, so 1e-6 s allow 4e-3.
    assert.ok(rates([1, 4]) > 2 - 5e-3);
  });

  test("rates scale proportionally across value magnitudes and time scales", (): void => {
    const base = AutoMovieKinematicsKeyPassing.rates({
      seconds: [1, 2],
      ways: [2, 3],
      stated: [null, null, null],
      speed: 4,
      acceleration: 3,
      braking: 2,
      jerk: 10,
      tolerance: 1e-6,
    });
    for (const valueScale of [1e-3, 1e3]) {
      for (const timeScale of [0.05, 50]) {
        const scaled = AutoMovieKinematicsKeyPassing.rates({
          seconds: [1 * timeScale, 2 * timeScale],
          ways: [2 * valueScale, 3 * valueScale],
          stated: [null, null, null],
          speed: 4 * (valueScale / timeScale),
          acceleration: 3 * (valueScale / (timeScale * timeScale)),
          braking: 2 * (valueScale / (timeScale * timeScale)),
          jerk: 10 * (valueScale / (timeScale * timeScale * timeScale)),
          tolerance: 1e-6 * timeScale,
        });
        const rateScale = valueScale / timeScale;
        base.forEach((value, index) => {
          assert.ok(
            Math.abs(scaled[index]! - value * rateScale) <= 1e-5 * Math.max(1, Math.abs(value)) * rateScale,
            `scale (${valueScale}, ${timeScale}) idx ${index}: ${scaled[index]} vs ${value * rateScale}`,
          );
        });
      }
    }
  });

  test("computes passing rates directly without 30-step reach bisections or repeated PathTiming.time loops", (): void => {
    const noJerk = watchHost(Math, "sqrt", () =>
      AutoMovieKinematicsKeyPassing.rates({
        seconds: [1, 4],
        ways: [1, 1],
        stated: [null, null, null],
        speed: 3,
        acceleration: 2,
        braking: 2,
        jerk: null,
        tolerance: 1e-4,
      }),
    );
    assert.ok(noJerk.value[1]! > 1.9 && noJerk.value[1]! <= 2.001, `got ${noJerk.value[1]}`);
    // Closed-form L3 uses <= 15 sqrt calls; bisection over PathTiming.time uses > 80.
    assert.ok(noJerk.calls.length <= 15, `expected <= 15 sqrt calls without jerk, got ${noJerk.calls.length}`);

    const withJerk = watchHost(Math, "sqrt", () =>
      AutoMovieKinematicsKeyPassing.rates({
        seconds: [1.2, 4],
        ways: [1, 1],
        stated: [null, null, null],
        speed: 3,
        acceleration: 2,
        braking: 2,
        jerk: 8,
        tolerance: 1e-4,
      }),
    );
    assert.ok(withJerk.value[1]! > 0.8 && withJerk.value[1]! < 2, `got ${withJerk.value[1]}`);
    // Closed-form L4 jerkReach + 1D L3 braking root uses <= 40 sqrt calls;
    // nested bisection over PathTiming.time uses > 200.
    assert.ok(withJerk.calls.length <= 40, `expected <= 40 sqrt calls with jerk, got ${withJerk.calls.length}`);
  });
});
