import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  type ILandingDescent,
  type ILandingDescentCourse,
  prepareLandingDescent,
} from "./prepareLandingDescent";

const REST: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const LANDING: ILandingDescent = {
  root: REST,
  velocity: { x: 0, y: -2.5, z: 0 },
  rest: REST,
  travel: 0.4,
  seconds: 1,
};

describe("prepareLandingDescent", () => {
  test("the spring pushes back in proportion to its travel and its speed", () => {
    const { position }: ILandingDescentCourse = prepare(LANDING);
    const h: number = 1e-4;
    const terms = (t: number): readonly [number, number, number] => {
      const [a, b, c] = [position(t - h).y, position(t).y, position(t + h).y];
      return [(a - 2 * b + c) / h ** 2, (c - a) / (2 * h), b - REST.y];
    };
    // One stiffness k/m and critical damping 2 sqrt(k/m) explain every second.
    for (const t of [0.05, 0.1, 0.3, 0.6]) {
      const [acceleration, speed, offset] = terms(t);
      assert.ok(Math.abs(acceleration + 2 * 8 * speed + 64 * offset) < 1e-3);
    }
  });

  test("a hard fall stops at its travel and a soft one settles in its time", () => {
    const hard: ILandingDescentCourse = prepare({
      ...LANDING,
      velocity: { x: 0, y: -6, z: 0 },
      travel: 0.2,
    });
    assert.ok(Math.abs(hard.position(hard.bottom!).y - (REST.y - 0.2)) < 1e-12);
    const soft: ILandingDescentCourse = prepare(LANDING);
    assert.ok(soft.position(soft.bottom!).y > REST.y - 0.4);
    assert.ok(Math.abs(soft.position(1).y - REST.y) < 1e-3);
  });

  test("a jump's landing is at its lowest when players' landings are", () => {
    // Ortega et al. 2010: the absorption lasts 0.144 ± 0.034 s of nearly a second.
    const { bottom }: ILandingDescentCourse = prepare(LANDING);
    assert.ok(Math.abs(bottom! - 0.144) < 0.034);
  });

  test("an arrival off its rest keeps the travel and never bounces above both", () => {
    for (const y of [0.85, 1.1]) {
      const { position }: ILandingDescentCourse = prepare({
        ...LANDING,
        root: { x: -0.2, y, z: 0.1 },
        velocity: { x: 1, y: -3, z: 0 },
        travel: 0.3,
      });
      for (let t: number = 0; t <= 1; t += 1 / 240) {
        assert.ok(position(t).y >= REST.y - 0.3);
        assert.ok(position(t).y <= Math.max(y, REST.y));
      }
      assert.deepEqual(position(0), { x: -0.2, y, z: 0.1 });
    }
  });

  test("an arrival below the travel has no landing", () => {
    assert.equal(
      prepareLandingDescent({ ...LANDING, root: { x: 0, y: 0.5, z: 0 } }),
      null,
    );
  });
});

function prepare(descent: ILandingDescent): ILandingDescentCourse {
  const course: ILandingDescentCourse | null = prepareLandingDescent(descent);
  assert.ok(course !== null);
  return course;
}
