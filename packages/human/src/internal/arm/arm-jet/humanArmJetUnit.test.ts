import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetUnit } from "./humanArmJetUnit";

const TOLERANCE: number = 1e-12;

describe("humanArmJetUnit", () => {
  test("normalizes a moving vector and keeps its derivative tangent to the sphere", () => {
    // v(t) = [3 + t, 4, 0] at t = 0: unit [0.6, 0.8, 0], d/dt = (I - u u^T) [1, 0, 0] / 5.
    const v: AutoMovieVector3Jet2 = [
      [3, 1, 0],
      [4, 0, 0],
      [0, 0, 0],
    ];
    const u = humanArmJetUnit(v);
    near([u[0][0], u[1][0], u[2][0]], [0.6, 0.8, 0]);
    near([u[0][1], u[1][1], u[2][1]], [(1 - 0.36) / 5, -0.48 / 5, 0]);
    // u . u = 1 for all t: its first derivative u . u' vanishes.
    near([u[0][0] * u[0][1] + u[1][0] * u[1][1] + u[2][0] * u[2][1]], [0]);
  });

  test("keeps the second derivative consistent with |u|^2 = 1: u . u'' = -|u'|^2", () => {
    const v: AutoMovieVector3Jet2 = [
      [1, 0.5, 0.2],
      [2, -1, 0],
      [2, 0.3, -0.4],
    ];
    const u = humanArmJetUnit(v);
    const dot = (a: number[], b: number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
    const value: number[] = [u[0][0], u[1][0], u[2][0]];
    const first: number[] = [u[0][1], u[1][1], u[2][1]];
    const second: number[] = [u[0][2], u[1][2], u[2][2]];
    near([dot(value, value), dot(value, second)], [1, -dot(first, first)]);
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
