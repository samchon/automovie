import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimingTrack } from "./ITimingTrack";
import { limitedSpans } from "./limitedSpans";

/** One number over the parameter from 0 to 1, a cubic, with only the limits that are stated. */
const number = (cubic: readonly number[], limits: Partial<ITimingTrack>): ITimingTrack => ({
  index: 0, along: false, knots: Float64Array.of(0, 1), cubics: Float64Array.from(cubic), squares: new Float64Array(0),
  speed: Infinity, gain: Infinity, braking: Infinity, jerk: Infinity, ...limits,
});
const even = { times: [0, 1], coefficients: [0, 1, 0, 0] } as const;

describe("The stretches in which a limit is reached", (): void => {
  test("one that is reached twice is told twice, and not between", (): void => {
    // The speed 2 u² - 2 u + 1 is 1 at both ends and a half in the middle.
    const spans = limitedSpans(even, [number([0, 1, -1, 2 / 3], { speed: 1 })]);
    const away = Math.sqrt(0.2495);
    assert.deepEqual(spans.map(({ by }) => by), ["speed", "speed"]);
    const ends = spans.flatMap(({ interval }) => [interval.start, interval.end]);
    [0, 0.5 - away, 0.5 + away, 1].forEach((end, at) => assert.ok(Math.abs(ends[at]! - end) <= 2e-6, `${ends[at]} for ${end}`));
  });

  test("one that is held is one stretch, and a lower one is none", (): void => {
    const line = [0, 3, 0, 0] as const;
    assert.deepEqual(limitedSpans(even, [number(line, { speed: 3 })]).map(({ interval }) => interval), [{ start: 0, end: 1 }]);
    assert.deepEqual(limitedSpans(even, [number(line, { speed: 3.1, gain: 1, jerk: 1 })]), []);
    assert.deepEqual(limitedSpans(even, [number([2, 0, 0, 0], { speed: 0, gain: 0, jerk: 0 })]), []);
  });

  test("random movements agree with the chain rule at 2,000 seconds each", (): void => {
    let seed = 7;
    const draw = (from: number, to: number): number => {
      seed = (seed * 48271) % 2147483647;
      return from + ((to - from) * seed) / 2147483647;
    };
    for (let round = 0; round < 40; ++round) {
      const f = [0, draw(-1, 1), draw(-3, 3), draw(-3, 3)];
      // Its rate is a mix of three numbers above 0, so it never runs back, and it goes from 0 to 1.
      const [a, b, c] = [draw(0.1, 1), draw(0.1, 1), draw(0.1, 1)];
      const whole = (a + b + c) / 3;
      const s = [0, a / whole, (b - a) / whole, (a - 2 * b + c) / (3 * whole)];
      const at = (t: number): Record<"speed" | "acceleration" | "braking" | "jerk", number> => {
        const u = t * (s[1]! + t * (s[2]! + t * s[3]!));
        const rate = [s[1]! + t * (2 * s[2]! + 3 * t * s[3]!), 2 * s[2]! + 6 * t * s[3]!, 6 * s[3]!] as const;
        const bend = [f[1]! + u * (2 * f[2]! + 3 * u * f[3]!), 2 * f[2]! + 6 * u * f[3]!, 6 * f[3]!] as const;
        const speed = bend[0] * rate[0];
        const gain = (bend[1] * rate[0] ** 2 + bend[0] * rate[1]) * Math.sign(speed);
        const jerk = bend[2] * rate[0] ** 3 + 3 * bend[1] * rate[0] * rate[1] + bend[0] * rate[2];
        return { speed: Math.abs(speed), acceleration: gain, braking: -gain, jerk: Math.abs(jerk) };
      };
      const seconds = Array.from({ length: 2_001 }, (_, i): number => i / 2_000);
      const most = (by: keyof ReturnType<typeof at>): number => Math.max(1e-3, ...seconds.map((t) => at(t)[by]));
      const share = draw(0.5, 1);
      const limits = { speed: share * most("speed"), acceleration: share * most("acceleration"), braking: share * most("braking"), jerk: share * most("jerk") };
      const spans = limitedSpans({ times: [0, 1], coefficients: s }, [
        number(f, { speed: limits.speed, gain: limits.acceleration, braking: limits.braking, jerk: limits.jerk }),
      ]);
      for (const by of ["speed", "acceleration", "braking", "jerk"] as const) {
        const own = spans.filter((one) => one.by === by).map(({ interval }) => interval);
        for (const t of seconds) {
          const reached = at(t)[by] / limits[by];
          const inside = own.some(({ start, end }) => t >= start - 1e-5 && t <= end + 1e-5);
          const deep = own.some(({ start, end }) => t >= start + 1e-5 && t <= end - 1e-5);
          if (reached >= 0.9992) assert.ok(inside, `${by} at ${t} of round ${round}`);
          if (reached <= 0.9988) assert.equal(deep, false, `${by} at ${t} of round ${round}`);
        }
      }
    }
  });
});
