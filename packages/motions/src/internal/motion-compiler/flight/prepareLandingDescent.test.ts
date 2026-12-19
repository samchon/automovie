import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILandingDescent } from "./ILandingDescent";
import type { ILandingDescentCourse } from "./ILandingDescentCourse";
import { prepareLandingDescent } from "./prepareLandingDescent";

const LANDING: ILandingDescent = {
  offset: 0,
  velocity: -2.5,
  travel: 0.4,
  seconds: 1,
};

describe("prepareLandingDescent", () => {
  test("the spring pushes back in proportion to its travel and its speed", () => {
    const { height } = prepare(LANDING);
    const h: number = 1e-4;
    // One stiffness k/m and critical damping 2 sqrt(k/m) explain every second.
    for (const t of [0.05, 0.1, 0.3, 0.6]) {
      const [a, b, c]: number[] = [height(t - h), height(t), height(t + h)];
      const acceleration: number = (a! - 2 * b! + c!) / h ** 2;
      const speed: number = (c! - a!) / (2 * h);
      assert.ok(Math.abs(acceleration + 2 * 8 * speed + 64 * b!) < 1e-3);
    }
  });

  test("a hard fall stops at its travel and a soft one settles in its time", () => {
    const hard = prepare({ ...LANDING, velocity: -6, travel: 0.2 });
    assert.ok(Math.abs(hard.height(hard.course.bottom!) + 0.2) < 1e-12);
    const soft = prepare(LANDING);
    assert.ok(soft.height(soft.course.bottom!) > -0.4);
    assert.ok(Math.abs(soft.height(1)) < 1e-3);
  });

  test("a jump's landing is at its lowest when players' landings are", () => {
    // Ortega et al. 2010: the absorption lasts 0.144 ± 0.034 s of nearly a second.
    assert.ok(Math.abs(prepare(LANDING).course.bottom! - 0.144) < 0.034);
  });

  test("an arrival off its rest keeps the travel and never bounces above both", () => {
    for (const offset of [-0.15, 0.1]) {
      const { height } = prepare({
        ...LANDING,
        offset,
        velocity: -3,
        travel: 0.3,
      });
      for (let t: number = 0; t <= 1; t += 1 / 240) {
        assert.ok(height(t) >= -0.3);
        assert.ok(height(t) <= Math.max(offset, 0));
      }
      assert.equal(height(0), offset);
    }
  });

  test("an arrival below the travel has no landing", () => {
    assert.equal(prepareLandingDescent({ ...LANDING, offset: -0.5 }), null);
  });

  test("settling time follows the published spring law and is endless without descent", () => {
    const height: number = 0.93;
    for (const descent of [0.5, 4, 20]) {
      const expected: number = (8 * Math.E * prepareLandingDescent.TRAVEL * height) / descent;
      assert.ok(
        Math.abs(prepareLandingDescent.settling(descent, height) - expected) <=
          1e-12 * expected,
        `descent ${descent}`,
      );
    }
    assert.equal(prepareLandingDescent.settling(0, height), Infinity);
    assert.equal(prepareLandingDescent.settling(-2, height), Infinity);
  });
});

function prepare(descent: ILandingDescent): {
  readonly course: ILandingDescentCourse;
  readonly height: (t: number) => number;
} {
  const course: ILandingDescentCourse | null = prepareLandingDescent(descent);
  assert.ok(course !== null);
  return {
    course,
    height: (t: number): number => {
      const { held, carried } = course.settle(t);
      return descent.offset * held + descent.velocity * carried;
    },
  };
}
