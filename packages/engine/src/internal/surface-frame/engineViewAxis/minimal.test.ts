import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";


import { minimal } from "./minimal";

const near = (actual: readonly number[], expected: readonly number[]): boolean =>
  actual.every((value: number, index: number): boolean => Math.abs(value - expected[index]!) < 1e-12);

void test("carries the chart axis unturned along a straight axis", (): void => {
  const frame: IAutoMovieLoftSectionFrame = minimal(
    [
      { station: 0, point: [0, 0, 0] },
      { station: 1, point: [0, 1, 0] },
      { station: 2, point: [0, 2, 0] },
    ],
    [1, 0.5, 0],
    0.25,
  ).at(1.5);
  assert.ok(near(frame.origin, [0, 1.5, 0]));
  assert.ok(near(frame.u, [1, 0, 0]));
  assert.ok(near(frame.v, [0, 0, 1]));
});

void test("keeps every plane square to the curve's tangent", (): void => {
  const axis = minimal(
    [
      { station: 0, point: [0, 0, 0] },
      { station: 1, point: [1, 1, 0] },
      { station: 2, point: [0, 2, 1] },
    ],
    [1, 0, 0],
    0.1,
  );
  const frame: IAutoMovieLoftSectionFrame = axis.at(1.3);
  // A central difference of the origin is the tangent to O(h^2).
  const h: number = 1e-5;
  const ahead: IAutoMovieLoftSectionFrame = axis.at(1.3 + h);
  const behind: IAutoMovieLoftSectionFrame = axis.at(1.3 - h);
  const tangent: number[] = ahead.origin.map((value: number, index: number): number => (value - behind.origin[index]!) / (2 * h));
  const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  assert.ok(Math.abs(dot(frame.u, tangent)) < 1e-8);
  assert.ok(Math.abs(dot(frame.v, tangent)) < 1e-8);
  assert.ok(Math.abs(dot(frame.u, frame.u) - 1) < 1e-12);
});

void test("differentiates its own frame in station", (): void => {
  const axis = minimal(
    [
      { station: 0, point: [0, 0, 0] },
      { station: 1, point: [1, 1, 0] },
      { station: 2, point: [0, 2, 1] },
      { station: 3, point: [-1, 2, 2] },
    ],
    [1, 0, 0],
    0.001,
  );
  // Central differences of the frame read the first two derivatives to O(h^2); the double reflection adds O(step^4).
  const h: number = 1e-3;
  for (const station of [0.4, 1.3, 2.6]) {
    const jet = axis.jet!(station)!;
    const ahead: IAutoMovieLoftSectionFrame = axis.at(station + h);
    const here: IAutoMovieLoftSectionFrame = axis.at(station);
    const behind: IAutoMovieLoftSectionFrame = axis.at(station - h);
    for (const key of ["origin", "u", "v"] as const) {
      const first: number[] = here[key].map((_: number, i: number): number => (ahead[key][i]! - behind[key][i]!) / (2 * h));
      const second: number[] = here[key].map((value: number, i: number): number => (ahead[key][i]! - 2 * value + behind[key][i]!) / (h * h));
      first.forEach((value: number, i: number): void => assert.ok(Math.abs(value - jet.first[key][i]!) < 1e-5, `${key}' at ${station}`));
      second.forEach((value: number, i: number): void => assert.ok(Math.abs(value - jet.second[key][i]!) < 1e-3, `${key}'' at ${station}`));
    }
  }
});
