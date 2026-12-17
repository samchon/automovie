import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCoreRandom } from "@automovie/core";

import type { IMotionMargin } from "./IMotionMargin";
import { certifyMotionMargins } from "./certifyMotionMargins";

/** A margin that is a function of the second alone. */
function margin(
  read: (time: number) => number,
  rate: (start: number, end: number) => number,
  resolution: number = 1e-9,
): IMotionMargin<number> {
  return { read: (time: number): number => read(time), rate, resolution };
}

const second = (time: number): number => time;

describe("certifyMotionMargins", () => {
  // hpp-core tests/test-continuous-validation.cc, continuous_validation_straight:
  // wherever discrete checking at 0.05 finds a collision, the dichotomy refuses.
  test("refuses every random arm path on which dense sampling finds a collision", () => {
    const random = AutoMovieCoreRandom.createRandom("00000000000000c4");
    let index: number = 0;
    const draw = (): number => (random.float(index++) * 2 - 1) * Math.PI;
    let refused: number = 0;
    let proven: number = 0;
    for (let path: number = 0; path < 100; ++path) {
      // Three unit links in a plane against a disc, with straight joint paths.
      const from: number[] = [draw(), draw(), draw()];
      const to: number[] = [draw(), draw(), draw()];
      const disc = { x: 1.2, y: 0.8, radius: 0.25 };
      const points = (time: number): { x: number; y: number }[] => {
        let angle: number = 0;
        const tip = { x: 0, y: 0 };
        return [0, 1, 2].map((joint) => {
          angle += from[joint]! + (to[joint]! - from[joint]!) * time;
          tip.x += Math.cos(angle);
          tip.y += Math.sin(angle);
          return { ...tip };
        });
      };
      const gaps = [0, 1, 2].map(
        (joint) =>
          (time: number): number => {
            const { x, y } = points(time)[joint]!;
            return Math.hypot(x - disc.x, y - disc.y) - disc.radius;
          },
      );
      // Each joint moves the tip of link i by its rate times its lever.
      const margins = gaps.map((gap, tip) => {
        let speed: number = 0;
        for (let joint: number = 0; joint <= tip; ++joint)
          speed += Math.abs(to[joint]! - from[joint]!) * (tip - joint + 1);
        return margin(gap, () => speed);
      });
      let dense: number = Infinity;
      for (let i: number = 0; i <= 2000; ++i)
        for (const gap of gaps) dense = Math.min(dense, gap(i / 2000));
      const result = certifyMotionMargins({ start: 0, end: 1 }, second, margins);
      if (dense < 0) {
        ++refused;
        assert.ok(!result.success && result.type === "violated", `${path}`);
        assert.ok(gaps[result.index]!(result.time) < 0);
      } else if (dense > 0.01) {
        ++proven;
        assert.ok(result.success, `${path}`);
      }
    }
    assert.ok(refused > 10 && proven > 10, `${refused} ${proven}`);
  });

  test("finds a thin obstacle that the ends and the middle of the path clear", () => {
    // A point at 10 m/s crosses a wall 2 mm thick at 0.3.
    const result = certifyMotionMargins({ start: 0, end: 1 }, second, [
      margin(
        (t) => Math.abs(10 * t - 3) - 0.001,
        () => 10,
      ),
    ]);
    assert.ok(!result.success && result.type === "violated");
    assert.ok(Math.abs(result.time - 0.3) < 1e-4);
  });

  test("refuses a motion that goes out and returns inside one span", () => {
    // The travel from either end to the middle is 1 m and the room is 0.7 m.
    const result = certifyMotionMargins({ start: 0, end: 1 }, second, [
      margin(
        (t) => 0.7 - 4 * t * (1 - t),
        (a, b) => 4 * Math.max(Math.abs(1 - 2 * a), Math.abs(1 - 2 * b)),
      ),
    ]);
    assert.ok(!result.success && result.type === "violated");
  });

  test("leaves a path that only touches undecided and one that keeps off it proven", () => {
    const touch = (lift: number) =>
      certifyMotionMargins({ start: 0, end: 1 }, second, [
        margin(
          (t) => (t - 1 / 3) ** 2 + lift,
          (a, b) => 2 * Math.max(Math.abs(a - 1 / 3), Math.abs(b - 1 / 3)),
        ),
      ]);
    const touched = touch(0);
    assert.ok(!touched.success && touched.type === "uncertain");
    assert.ok(Math.abs(touched.span.start - 1 / 3) < 1e-4);
    assert.ok(Math.abs(touched.span.end - 1 / 3) < 1e-4);
    assert.deepEqual(touch(1e-6), { success: true });
    const entered = touch(-1e-6);
    assert.ok(!entered.success && entered.type === "violated");
  });

  test("accepts a contact held at zero and refuses what follows its release", () => {
    // Held until 1, then it presses in at 1 m/s.
    const held = margin(
      (t) => Math.min(0, 1 - t),
      (_a, b) => (b <= 1 ? 0 : 1),
    );
    assert.deepEqual(certifyMotionMargins({ start: 0, end: 1 }, second, [held]), {
      success: true,
    });
    const pressed = certifyMotionMargins({ start: 0, end: 2 }, second, [held]);
    assert.ok(!pressed.success && pressed.type === "violated");
  });

  test("searches on for a violation behind an undecided span", () => {
    const result = certifyMotionMargins({ start: 0, end: 1 }, second, [
      margin(
        (t) => (t < 0.5 ? Math.abs(t - 0.25) : 0.25 - 2 * (t - 0.5)),
        () => 2,
      ),
    ]);
    assert.ok(!result.success && result.type === "violated");
    assert.ok(result.time > 0.625);
  });

  test("never certifies a margin without a bound or a reading", () => {
    for (const rate of [Infinity, NaN]) {
      const result = certifyMotionMargins({ start: 0, end: 1 }, second, [
        margin(
          () => 1,
          () => rate,
        ),
      ]);
      assert.ok(!result.success && result.type === "uncertain");
    }
    const unread = certifyMotionMargins({ start: 0, end: 1 }, second, [
      margin(
        () => NaN,
        () => 1,
      ),
    ]);
    assert.ok(!unread.success && unread.type === "uncertain");
  });

  test("reads a distant pair once while a near pair is divided", () => {
    const reads: [number, number] = [0, 0];
    const states: number[] = [];
    const count = (pair: 0 | 1, gap: number): IMotionMargin<number> => ({
      read: (): number => {
        ++reads[pair];
        return gap;
      },
      rate: () => 1,
      resolution: 1e-9,
    });
    const result = certifyMotionMargins(
      { start: 0, end: 1 },
      (time: number): number => {
        states.push(time);
        return time;
      },
      [count(0, 5), count(1, 0.05)],
    );
    assert.deepEqual(result, { success: true });
    assert.equal(reads[0], 1);
    // Each read of 0.05 m at 1 m/s proves at most 0.1 s.
    assert.ok(reads[1] >= 10 && reads[1] <= 32, `${reads[1]}`);
    assert.equal(states.length, reads[1]);
    assert.equal(new Set(states).size, states.length);
  });

  test("does not read the last second, where a jump can follow", () => {
    const result = certifyMotionMargins({ start: 0, end: 1 }, second, [
      margin(
        (t) => (t === 1 ? -1 : 0.1),
        () => 1,
      ),
    ]);
    assert.deepEqual(result, { success: true });
  });
});
