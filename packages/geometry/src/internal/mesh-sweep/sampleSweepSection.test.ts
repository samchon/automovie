import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweepSection } from "@automovie/interface";

import { sampleSweepSection } from "./sampleSweepSection";

function close(actual: number[], expected: number[], what: string): void {
  assert.equal(actual.length, expected.length, what);
  actual.forEach((value: number, k: number): void =>
    assert.ok(
      Math.abs(value - expected[k]!) <= 1e-12,
      `${what} ${k}: ${value} vs ${expected[k]}`,
    ),
  );
}

function circle(
  centre: IAutoMovieSweepSection.IPoint,
): IAutoMovieSweepSection {
  return {
    type: "superellipse",
    right: 1,
    up: 1,
    left: 1,
    down: 1,
    exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
    centre,
  };
}

const angles: number[] = Array.from(
  { length: 8 },
  (_: unknown, k: number): number => (2 * Math.PI * k) / 8,
);

describe("sampleSweepSection", () => {
  test("samples a radial section at even angles without passing its radii", () => {
    close(
      sampleSweepSection({ section: { type: "radial", radii: [2, 2, 2] }, count: 4 }),
      [2, 2, 2, 2],
      "constant",
    );
    const waisted: number[] = sampleSweepSection({ section: { type: "radial", radii: [3, 0.01, 3, 0.01] }, count: 64 });
    assert.ok(waisted.every((radius) => radius >= 0.01 && radius <= 3), waisted.join());
    assert.deepEqual([waisted[0], waisted[16]], [3, 0.01]);
  });

  test("reads a centred superellipse's polar radius in closed form", () => {
    // An ellipse of half-axes 2 by 1: r = (cos^2 / 4 + sin^2)^(-1/2).
    const radii: number[] = sampleSweepSection({
      section: {
        type: "superellipse",
        right: 2,
        up: 1,
        left: 2,
        down: 1,
        exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
      },
      count: 8,
    });
    close(
      radii,
      angles.map(
        (a: number): number =>
          1 / Math.sqrt(Math.cos(a) ** 2 / 4 + Math.sin(a) ** 2),
      ),
      "ellipse",
    );
  });

  test("finds where each polar ray meets a general curve", () => {
    // A unit circle centred at (1/2, 0) meets the ray at angle a where
    // r^2 - r cos a - 3/4 = 0.
    close(
      sampleSweepSection({ section: circle({ x: 0.5, y: 0 }), count: 8 }),
      angles.map(
        (a: number): number => (Math.cos(a) + Math.sqrt(Math.cos(a) ** 2 + 3)) / 2,
      ),
      "offset circle",
    );
    // The diamond |x| + |y| = 1 has radius 1 / (|cos| + |sin|).
    close(
      sampleSweepSection({
        section: {
          type: "polygon",
          points: [
            { x: 1, y: 0 },
            { x: 0, y: 1 },
            { x: -1, y: 0 },
            { x: 0, y: -1 },
          ],
        },
        count: 8,
      }),
      angles.map(
        (a: number): number => 1 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))),
      ),
      "diamond",
    );
  });

  test("refuses too few samples or radii and a nonpositive radius", () => {
    assert.throws(
      () => sampleSweepSection({ section: circle({ x: 0, y: 0 }), count: 2 }),
      /^Error: section sampling needs an integer count of at least 3$/,
    );
    assert.throws(
      () => sampleSweepSection({ section: { type: "radial", radii: [1, 1] }, count: 4 }),
      /^Error: radial section needs at least three radii$/,
    );
    assert.throws(
      () =>
        sampleSweepSection({ section: { type: "radial", radii: [1, 0, 1] }, count: 4 }),
      /^Error: radial section radius 1 must be positive$/,
    );
  });

  test("refuses a curve through its origin or turning clockwise", () => {
    assert.throws(
      () =>
        sampleSweepSection({
          section: {
            type: "polygon",
            points: [
              { x: 0, y: 0 },
              { x: 1, y: 0 },
              { x: 0, y: 1 },
            ],
          },
          count: 4,
        }),
      /^Error: section curve passes through its origin$/,
    );
    assert.throws(
      () =>
        sampleSweepSection({
          section: {
            type: "polygon",
            points: [
              { x: 1, y: 0 },
              { x: 0, y: -1 },
              { x: -1, y: 0 },
              { x: 0, y: 1 },
            ],
          },
          count: 4,
        }),
      /^Error: section curve must be star-shaped about its origin and counterclockwise$/,
    );
  });
});
