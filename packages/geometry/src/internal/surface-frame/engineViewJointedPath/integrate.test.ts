import assert from "node:assert/strict";
import { test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { integrate } from "./integrate";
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
