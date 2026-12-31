import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solveMassLean } from "./solveMassLean";

describe("Closed form of a mass over its load", (): void => {
  test("a brief parabolic load and its subdivision have one continuous place and rate", (): void => {
    const zero = { x: 0, y: 0, z: 0 };
    const speed: number = 3.25;
    const base = { kept: 1, shift: zero, speed };
    const point = (x: number, z: number) => ({ x, y: 0, z });
    type IPiece = Parameters<typeof solveMassLean>[0][number];
    const before: IPiece = { ...base, seconds: 0.45, load: [point(0.03, -0.06), zero, zero] };
    const after: IPiece = { ...base, seconds: 0.275, load: [point(0.12, -0.01), zero, zero] };
    const start = point(0.13, -0.24);
    const end = point(0.07, -0.001);
    type IPoint = ReturnType<ReturnType<typeof solveMassLean>[number]>;
    const same = (a: IPoint, b: IPoint): void => {
      assert.ok(AutoMovieGeometryVector3.distance(a.place, b.place) < 1e-12);
      assert.ok(AutoMovieGeometryVector3.distance(a.rate, b.rate) < 1e-12);
    };
    // The split changes the representation at wT = 1. A long span must never need a growing exponential.
    for (const span of [5e-10, 1e-6, 1e-3, 0.99 / speed, 1 / speed, 1.01 / speed, 800 / speed]) {
      for (const curved of [false, true]) {
        const origin = point(0.01, -0.1);
        const rate = AutoMovieGeometryVector3.scale(point(0.07, -0.03), 1 / span);
        const bend = curved ? AutoMovieGeometryVector3.scale(point(-0.05, 0.09), 1 / (span * span)) : zero;
        const load = (u: number, seconds: number): IPiece => ({
          ...base, seconds,
          load: [AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(origin, rate, u), bend, u * u), AutoMovieGeometryVector3.addScaled(rate, bend, 2 * u), bend],
        });
        const half: number = span / 2;
        const one = solveMassLean([before, load(0, span), after], start, end);
        const two = solveMassLean([before, load(0, half), load(half, half), after], start, end);
        same(one[0]!(before.seconds), one[1]!(0));
        same(one[1]!(span), one[2]!(0));
        same(two[1]!(half), two[2]!(0));
        for (const u of [span, 0, half, span / 4, 1.5 * half])
          same(one[1]!(u), u <= half ? two[1]!(u) : two[2]!(u - half));
      }
    }
  });

  test("a pulse keeps its integral and a real mass join keeps its shift", (): void => {
    const zero = { x: 0, y: 0, z: 0 };
    const speed: number = 4;
    const seconds: number = 5e-10;
    const base = { speed, kept: 1, shift: zero };
    const direction = { x: 1, y: 0, z: 0 };
    const pulse = {
      ...base, seconds,
      load: [zero, AutoMovieGeometryVector3.scale(direction, 1 / seconds), AutoMovieGeometryVector3.scale(direction, -1 / (seconds * seconds))],
    } as const;
    // At the start, c' = w² ∫ exp(-wt) p(t) dt. The area under this pulse is T/6.
    const first = solveMassLean([pulse], zero, zero)[0]!;
    const rate: number = first(0).rate.x;
    const upper: number = (speed * speed * seconds) / 6;
    assert.ok(rate > upper * AutoMovieGeometryMath.exp(-speed * seconds) && rate < upper);
    const shift = { x: -0.03, y: 0, z: 0.11 };
    const joined = solveMassLean([pulse, { ...base, kept: 0.7, shift, seconds: 0.1, load: null }], zero, zero);
    const left = joined[0]!(seconds);
    const right = joined[1]!(0);
    assert.ok(AutoMovieGeometryVector3.distance(right.place, AutoMovieGeometryVector3.addScaled(shift, left.place, 0.7)) < 1e-12);
    assert.ok(AutoMovieGeometryVector3.distance(right.place, left.place) > 0.1);
  });
});
