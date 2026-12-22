import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import type { IMassState } from "./IMassState";
import type { IPressureSpan } from "./IPressureSpan";
import { prepareMassPath } from "./prepareMassPath";

const frequency: number = 3.2;

function at(z: number, x: number = 0, y: number = 0): IAutoMovieVector3 {
  return { x, y, z };
}
function rest(position: IAutoMovieVector3): IMassState {
  return { position, velocity: at(0) };
}
function span(start: number, end: number, from: IAutoMovieVector3, to: IAutoMovieVector3 = from, flight: boolean = false): IPressureSpan {
  return { start, end, from, to, flight };
}

const walk: readonly IPressureSpan[] = [
  span(0, 0.3, at(0)),
  span(0.3, 0.7, at(0, 0.1)),
  span(0.7, 0.8, at(0, 0.1), at(0.6, -0.1, 0.17)),
  span(0.8, 1.2, at(0.6, -0.1, 0.17)),
  span(1.2, 1.6, at(0.6, 0, 0.17)),
];

test("a pendulum moved between two rests follows its closed form", () => {
  // From rest over a pressure A: x = A (1 - cosh w t), and the second half
  // mirrors the first, so x(T / 2) = d / 2.
  const distance: number = 0.4, seconds: number = 1.2;
  const { read, shifts } = prepareMassPath({
    spans: [span(0, seconds / 2, at(0)), span(seconds / 2, seconds, at(distance))],
    frequency, first: rest(at(0)), last: rest(at(distance)),
  });
  const shift: number = -distance / (2 * (Math.cosh(frequency * seconds / 2) - 1));
  assert.ok(nclose(shifts[0].z, shift, 1e-12));
  assert.ok(nclose(shifts[1].z, -shift, 1e-12));
  for (const t of [0.1, 0.35, 0.6])
    assert.ok(nclose(read(t).position.z, shift * (1 - Math.cosh(frequency * t)), 1e-12), `at ${t}`);
});

test("the path solves the pendulum over the pressure and joins without a jump", () => {
  const { read, shifts } = prepareMassPath({
    spans: walk, frequency, first: rest(at(0)), last: rest(at(0.6, 0, 0.17)),
  });
  const h: number = 1e-4;
  for (const [k, { start, end, from, to }] of walk.entries()) {
    for (const share of [0.2, 0.5, 0.8]) {
      const t: number = start + (end - start) * share;
      for (const axis of ["x", "y", "z"] as const) {
        const pressure: number = from[axis] + (to[axis] - from[axis]) * share +
          (k === 0 ? shifts[0][axis] : k === walk.length - 1 ? shifts[1][axis] : 0);
        const rate: number = (read(t + h).velocity[axis] - read(t - h).velocity[axis]) / (2 * h);
        const slope: number = (read(t + h).position[axis] - read(t - h).position[axis]) / (2 * h);
        assert.ok(nclose(rate, frequency ** 2 * (read(t).position[axis] - pressure), 1e-6));
        assert.ok(nclose(slope, read(t).velocity[axis], 1e-6));
      }
    }
    const before: IMassState = read(start - 1e-9), after: IMassState = read(start + 1e-9);
    assert.ok(vclose(before.position, after.position, 1e-7));
    assert.ok(vclose(before.velocity, after.velocity, 1e-6));
  }
  assert.ok(vclose(read(1.6 - 1e-9).velocity, at(0), 1e-6));
});

test("the path of a mirrored walk run backward is the mirrored path", () => {
  const { read } = prepareMassPath({ spans: walk, frequency, first: rest(at(0)), last: rest(at(0.6, 0, 0.17)) });
  function flip({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: -x, y: 0.17 - y, z: 0.6 - z };
  }
  const back = prepareMassPath({
    spans: walk.map((s: IPressureSpan) => span(1.6 - s.end, 1.6 - s.start, flip(s.to), flip(s.from))).reverse(),
    frequency, first: rest(at(0)), last: rest(at(0.6, 0, 0.17)),
  });
  for (const t of [0.05, 0.4, 0.75, 1.1, 1.5])
    assert.ok(vclose(back.read(1.6 - t).position, flip(read(t).position), 1e-12));
});

test("a flight keeps the level velocity and a support does not", () => {
  const { read } = prepareMassPath({
    spans: [span(0, 0.4, at(0)), span(0.4, 0.6, at(0), at(0.9), true), span(0.6, 1, at(0.9))],
    frequency, first: rest(at(0)), last: rest(at(0.9)),
  });
  assert.ok(nclose(read(0.42).velocity.z, read(0.58).velocity.z, 1e-12));
  assert.ok(read(0.42).velocity.z > 0.5);
  assert.ok(Math.abs(read(0.3).velocity.z - read(0.38).velocity.z) > 0.1);
});

test("a stance of ten minutes stays bounded, and one support moves the root by itself", () => {
  const { read } = prepareMassPath({
    spans: [span(0, 600, at(0)), span(600, 601, at(0), at(0.3)), span(601, 1200, at(0.3))],
    frequency, first: rest(at(0)), last: rest(at(0.3)),
  });
  assert.ok(nclose(read(300).position.z, 0, 1e-12));
  assert.ok(nclose(read(600.5).position.z, 0.15, 1e-12));
  const single = prepareMassPath({
    spans: [span(0, 1, at(0.1))], frequency, first: rest(at(0)), last: rest(at(0.2)),
  });
  assert.ok(nclose(single.read(0.5).position.z, 0.1, 1e-12));
});
