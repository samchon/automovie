import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solveMassLean } from "./solveMassLean";

describe("Closed-form cyclic DCM mass lean solver", (): void => {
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
      assert.ok(V.distance(a.place, b.place) < 1e-12);
      assert.ok(V.distance(a.rate, b.rate) < 1e-12);
    };
    // The split changes the representation at wT = 1. A long span must never need a growing exponential.
    for (const span of [5e-10, 1e-6, 1e-3, 0.99 / speed, 1 / speed, 1.01 / speed, 800 / speed]) {
      for (const curved of [false, true]) {
        const origin = point(0.01, -0.1);
        const rate = V.scale(point(0.07, -0.03), 1 / span);
        const bend = curved ? V.scale(point(-0.05, 0.09), 1 / (span * span)) : zero;
        const load = (u: number, seconds: number): IPiece => ({
          ...base, seconds,
          load: [V.addScaled(V.addScaled(origin, rate, u), bend, u * u), V.addScaled(rate, bend, 2 * u), bend],
        });
        const half: number = span / 2;
        const one = solveMassLean([before, load(0, span), after], start, end, null, 1e-12);
        const two = solveMassLean([before, load(0, half), load(half, half), after], start, end, null, 1e-12);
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
      load: [zero, V.scale(direction, 1 / seconds), V.scale(direction, -1 / (seconds * seconds))],
    } as const;
    // At the start, c' = w² ∫ exp(-wt) p(t) dt. The area under this pulse is T/6.
    const first = solveMassLean([pulse], zero, zero, null, 1e-12)[0]!;
    const rate: number = first(0).rate.x;
    const upper: number = (speed * speed * seconds) / 6;
    assert.ok(rate > upper * AutoMovieGeometryMath.exp(-speed * seconds) && rate < upper);
    const shift = { x: -0.03, y: 0, z: 0.11 };
    const joined = solveMassLean([pulse, { ...base, kept: 0.7, shift, seconds: 0.1, load: null }], zero, zero, null, 1e-12);
    const left = joined[0]!(seconds);
    const right = joined[1]!(0);
    assert.ok(V.distance(right.place, V.addScaled(shift, left.place, 0.7)) < 1e-12);
    assert.ok(V.distance(right.place, left.place) > 0.1);
  });

  test("closes a rotated and shifted cyclic gait in 1 pass to machine precision", (): void => {
    const theta: number = Math.PI / 6;
    const c: number = AutoMovieGeometryMath.cos(theta);
    const s: number = AutoMovieGeometryMath.sin(theta);
    const turn = ({ x, y, z }: { x: number; y: number; z: number }) => ({
      x: c * x - s * z,
      y,
      z: s * x + c * z,
    });
    const back = ({ x, y, z }: { x: number; y: number; z: number }) => ({
      x: c * x + s * z,
      y,
      z: -s * x + c * z,
    });
    const shift = { x: 0.6, y: 0, z: 0.2 };
    const pieces = [
      {
        seconds: 0.4,
        speed: 3.1,
        kept: 1,
        shift: { x: 0, y: 0, z: 0 },
        load: [
          { x: 0.1, y: 0, z: 0.05 },
          { x: 0.2, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
        ],
      },
      {
        seconds: 0.1,
        speed: 3.1,
        kept: 1,
        shift: { x: 0, y: 0, z: 0 },
        load: null,
      },
      {
        seconds: 0.4,
        speed: 3.1,
        kept: 1,
        shift: { x: 0, y: 0, z: 0 },
        load: [
          { x: 0.45, y: 0, z: -0.05 },
          { x: 0.1, y: 0, z: 0.1 },
          { x: 0, y: 0, z: 0 },
        ],
      },
    ] as const;

    const written = solveMassLean(
      pieces,
      { x: 0, y: 0, z: 0 },
      { x: 0.5, y: 0, z: 0 },
      { turn, back, shift },
      1e-9,
    );
    const start = written[0]!(0);
    const end = written[2]!(0.4);
    const expectedEndPlace = V.add(turn(start.place), shift);
    const expectedEndRate = turn(start.rate);
    assert.ok(V.distance(end.place, expectedEndPlace) < 1e-9, `place closure miss: ${V.distance(end.place, expectedEndPlace)}`);
    assert.ok(V.distance(end.rate, expectedEndRate) < 1e-9, `rate closure miss: ${V.distance(end.rate, expectedEndRate)}`);

    const split = solveMassLean(
      [pieces[0], pieces[1], { ...pieces[2], seconds: 0.2 }, {
        ...pieces[2], seconds: 0.2, load: [{ x: 0.47, y: 0, z: -0.03 }, pieces[2].load[1], pieces[2].load[2]],
      }],
      { x: 0, y: 0, z: 0 }, { x: 0.5, y: 0, z: 0 }, { turn, back, shift }, 1e-9,
    );
    for (const second of [0, 0.1, 0.2, 0.3, 0.4]) {
      const whole = written[2]!(second);
      const half = second <= 0.2 ? split[2]!(second) : split[3]!(second - 0.2);
      assert.ok(V.distance(whole.place, half.place) < 1e-12);
      assert.ok(V.distance(whole.rate, half.rate) < 1e-12);
    }
  });
});
