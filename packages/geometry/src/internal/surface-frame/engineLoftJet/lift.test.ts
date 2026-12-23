import assert from "node:assert/strict";
import { test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILift } from "./ILift";
import { lift } from "./lift";
import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";

const N: number = 4;
const row = (value: number): number[] => new Array<number>(2 * N).fill(value);
const zero = (): AutoMovieVector3Tuple => [0, 0, 0];
const near = (actual: readonly number[], expected: readonly number[]): boolean =>
  actual.length === expected.length && actual.every((value: number, index: number): boolean => Math.abs(value - expected[index]!) < 1e-12);

void test("adds h w and its product-rule station derivatives along the lift directions", (): void => {
  // h = 2, h_s = 3, h_ss = 4 at every phase; w = x, w_s = y, w_ss = z.
  const prepared: ILift = {
    a: { value: [], slope: [] },
    b: { value: [], slope: [] },
    weights: [],
    c: [row(2), row(3), row(4)],
    directions: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  };
  const jet: IAutoMovieLoftSurfaceJet = { p: [0, 0, 5], s: zero(), t: zero(), ss: zero(), st: zero(), tt: zero() };
  lift(jet, prepared, N, 0.4);
  assert.ok(near(jet.p, [2, 0, 5]));
  assert.ok(near(jet.s, [3, 2, 0]));
  assert.ok(near(jet.ss, [4, 6, 2]));
});

void test("adds nothing to the phase derivatives of a phase-constant lift", (): void => {
  const prepared: ILift = {
    a: { value: [], slope: [] },
    b: { value: [], slope: [] },
    weights: [],
    c: [row(2), row(3), row(4)],
    directions: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  };
  const jet: IAutoMovieLoftSurfaceJet = { p: zero(), s: zero(), t: [0, 1, 0], ss: zero(), st: zero(), tt: [0, 0, -1] };
  lift(jet, prepared, N, 1.9);
  assert.ok(near(jet.t, [0, 1, 0]));
  assert.ok(near(jet.st, [0, 0, 0]));
  assert.ok(near(jet.tt, [0, 0, -1]));
});
