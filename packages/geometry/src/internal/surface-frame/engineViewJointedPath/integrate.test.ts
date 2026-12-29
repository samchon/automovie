import assert from "node:assert/strict";
import { test, vi } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { FULL_TURN_COEFFS } from "./FULL_TURN_COEFFS";
import { create } from "./create";
import { integrate } from "./integrate";
import { prepare } from "./prepare";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";

const turn = (angle: number): IAutoMovieViewJointedPath.ITurn => ({ centre: 1, half: 1, angle, axis: [0, 0, 1], setback: 0, start: 0 });
const near = (actual: readonly number[], expected: readonly number[]): boolean =>
  actual.every((value: number, index: number): boolean => Math.abs(value - expected[index]!) < 1e-12);

void test("integrates an unturned tangent to the travelled length", (): void => {
  assert.ok(near(integrate([1, 0, 0], turn(0), 3), [3, 0, 0]));
  assert.ok(near(integrate([1, 0, 0], turn(Math.PI / 2), 0), [0, 0, 0]));
});

void test("displaces a full right-angle turn equally along both segments", (): void => {
  // The smoothstep is symmetric about the turn's middle, so the x and y travel match.
  const sum: AutoMovieVector3Tuple = integrate([1, 0, 0], turn(Math.PI / 2), 2);
  assert.ok(Math.abs(sum[0] - sum[1]) < 1e-12);
  assert.ok(sum[0] > 0 && sum[0] < 2);
  assert.equal(sum[2], 0);
});

test("prepares a turn's axis once across the displacement quadrature", (): void => {
  let reads: number = 0;
  const axis: AutoMovieVector3Tuple = [0, 0, 1];
  const arc: IAutoMovieViewJointedPath.ITurn = {
    ...turn(Math.PI / 2),
    get axis(): AutoMovieVector3Tuple { ++reads; return axis; },
  };
  const result: AutoMovieVector3Tuple = integrate([1, 0, 1], arc, 2);
  assert.ok(Math.abs(result[2] - 2) < 1e-12);
  assert.equal(reads, 1);
  axis[2] = -1;
  const reverse: AutoMovieVector3Tuple = integrate([1, 0, 1], arc, 2);
  assert.ok(near(reverse, [result[0], -result[1], result[2]]));
});

test("derives every stored full turn moment by exact polynomial integration", () => {
  let power = [1n];
  let factorial = 1n;
  const expected: number[] = [];
  for (let n = 0; n <= 30; ++n) {
    if (n > 0) {
      factorial *= BigInt(n);
      const next = Array<bigint>(power.length + 5).fill(0n);
      for (const [i, factor] of power.entries()) {
        next[i] = next[i]! - factor;
        next[i + 3] = next[i + 3]! + 20n * factor;
        next[i + 4] = next[i + 4]! - 30n * factor;
        next[i + 5] = next[i + 5]! + 12n * factor;
      }
      power = next;
    }
    let numerator = 0n;
    let denominator = 1n;
    for (const [i, factor] of power.entries()) {
      numerator = numerator * BigInt(i + 1) + factor * denominator;
      denominator *= BigInt(i + 1);
    }
    if (n % 2) assert.equal(numerator, 0n);
    else {
      const scaled = (numerator << 240n) / (denominator * (1n << BigInt(n)) * factorial);
      expected.push((n % 4 ? -1 : 1) * Number(scaled) / Number(1n << 240n));
    }
  }
  assert.deepEqual(FULL_TURN_COEFFS, expected);
});

test("counts full and partial turn evaluations at adjacent stations and near opposite setbacks", () => {
  // Each sine/cosine pair checks finiteness and reduces the absolute angle.
  const trig = vi.spyOn(Math, "abs");
  try {
    for (const n of [8, 16]) {
      const centres: AutoMovieVector3Tuple[] = Array.from({ length: n + 2 }, (_, i) =>
        [10 * i, 5 * (i % 2), 0]);
      trig.mockClear();
      const path = prepare(centres, Array<number>(n).fill(1));
      assert.ok(path.success);
      const half = path.value.turns[0]!.angle / 2;
      const halves = () => trig.mock.calls.filter(([x]) => x === half).length;
      assert.equal(halves(), 2 * n);
      trig.mockClear();
      const axis = create(centres[0]!, path.value.directions[0]!, [0, 0, 1], path.value.turns);
      assert.equal(halves(), 2 * n);
      const last = path.value.turns.at(-1)!;
      const end = last.start + 2 * last.half + path.value.lengths.at(-1)! - last.setback;
      assert.ok(near(axis.at(end).origin, centres.at(-1)!));
      for (const item of path.value.turns) {
        const after = item.start + 2 * item.half;
        assert.ok(near(axis.at(after).origin, axis.at(after - after * Number.EPSILON).origin));
      }
      assert.ok(near(axis.at(end).origin, centres.at(-1)!));
      for (const angle of [1.2 - Number.EPSILON, 1.2, 1.2 + Number.EPSILON, Math.PI - 1e-6]) {
        trig.mockClear();
        let drift = 0;
        for (let i = 0; i < n; ++i) {
          const full = integrate([1, 0, 0], turn(angle), 2);
          const before = integrate([1, 0, 0], turn(angle), 2 - Number.EPSILON);
          drift += Math.hypot(full[0] - before[0], full[1] - before[1]);
        }
        assert.equal(trig.mock.calls.length, n * (2 + 2 * (angle <= 1.2 ? 21 : 31)));
        assert.ok(drift < n * 1e-13);
      }
    }
    const folded = prepare([[0, 0, 0], [1, 0, 0], [0, 1e-6, 0]], [1]);
    assert.ok(!folded.success);
    const short = prepare([[0, 0, 0], [1, 0, 0], [0, 1e-6, 0]], [1e-8]);
    assert.ok(short.success && short.value.turns[0]!.setback > 0);
  } finally {
    trig.mockRestore();
  }
});

test("evaluates full-turn series and scalar-collapsed partial quadrature matching 80-node oracle", (): void => {
  const gauss = [
    [-0.9739065285171717, 0.0666713443086881],
    [-0.8650633666889845, 0.1494513491505806],
    [-0.6794095682990244, 0.219086362515982],
    [-0.4333953941292472, 0.2692667193099963],
    [-0.1488743389816312, 0.2955242247147529],
    [0.1488743389816312, 0.2955242247147529],
    [0.4333953941292472, 0.2692667193099963],
    [0.6794095682990244, 0.219086362515982],
    [0.8650633666889845, 0.1494513491505806],
    [0.9739065285171717, 0.0666713443086881],
  ] as const;
  const oracle = (
    tangent: AutoMovieVector3Tuple,
    axis: AutoMovieVector3Tuple,
    angle: number,
    half: number,
    length: number,
  ): AutoMovieVector3Tuple => {
    const span: number = 2 * half;
    const width: number = length / 8;
    const proj: number = axis[0] * tangent[0] + axis[1] * tangent[1] + axis[2] * tangent[2];
    const px: number = axis[1] * tangent[2] - axis[2] * tangent[1];
    const py: number = axis[2] * tangent[0] - axis[0] * tangent[2];
    const pz: number = axis[0] * tangent[1] - axis[1] * tangent[0];
    const sum: AutoMovieVector3Tuple = [0, 0, 0];
    for (let p: number = 0; p < 8; ++p) {
      for (const [node, wt] of gauss) {
        const sigma: number = width * (p + (node + 1) / 2);
        const u: number = sigma / span;
        const th: number = angle * u * u * u * (10 - 15 * u + 6 * u * u);
        const c: number = Math.cos(th);
        const s: number = Math.sin(th);
        const k: number = (1 - c) * proj;
        const w: number = (wt * width) / 2;
        sum[0] += (tangent[0] * c + px * s + axis[0] * k) * w;
        sum[1] += (tangent[1] * c + py * s + axis[1] * k) * w;
        sum[2] += (tangent[2] * c + pz * s + axis[2] * k) * w;
      }
    }
    return sum;
  };

  // Non-orthogonal tangent and tilted unit axis across full and partial turns.
  const axis: AutoMovieVector3Tuple = [0, 0.6, 0.8];
  for (const [angle, half, share] of [
    [0.35, 1.2, 1],
    [Math.PI / 2, 1.5, 1],
    [Math.PI - 1e-4, 0.8, 1],
    [2 * Math.PI, 1.0, 1],
    [0.5, 1.0, 0.37],
    [1.1, 1.0, 0.73],
    [1.2, 1.0, 0.99],
    [1.2 - Number.EPSILON, 1.0, 1 - Number.EPSILON],
    [1.2 + Number.EPSILON, 1.0, 1 - Number.EPSILON],
    [Math.PI - 1e-6, 1.0, 1 - Number.EPSILON],
    [2.7, 1.4, 0.61],
  ] as const) {
    let tangentReads: number = 0;
    const raw: [number, number, number] = [0.6, 0.8, 0.3];
    const tracked: AutoMovieVector3Tuple = [raw[0], raw[1], raw[2]];
    Object.defineProperty(tracked, 0, {
      enumerable: true,
      get: () => {
        ++tangentReads;
        return raw[0];
      },
    });
    const length: number = 2 * half * share;
    const got: AutoMovieVector3Tuple = integrate(tracked, { centre: 1, half, angle, axis, setback: 0, start: 0 }, length);
    const ref: AutoMovieVector3Tuple = oracle(raw, axis, angle, half, length);
    assert.ok(
      got.every((v, idx) => Math.abs(v - ref[idx]!) < 1e-13),
      `angle=${angle} share=${share}: ${got} vs ${ref}`,
    );
    // Pre-fix called rotate(tangent, ...) 80 times reading tangent[0] >= 80 times; collapsed form reads tangent[0] <= 4 times.
    assert.ok(tangentReads <= 4, `expected <= 4 tangent[0] reads, got ${tangentReads}`);
  }
});
