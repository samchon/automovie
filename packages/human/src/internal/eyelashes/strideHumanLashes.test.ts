import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { strideHumanLashes } from "./strideHumanLashes";

const STEPS: number = 24;

/** Lashes of 8 to 11 mm that bend evenly by the stated angles. */
const lashes = (...turns: readonly number[]): AutoMovieVector3Tuple[][] => turns.map((turn, i): AutoMovieVector3Tuple[] => {
  const line: AutoMovieVector3Tuple[] = [[0.002 * i, 0, 0]];
  for (let k: number = 0; k < STEPS; ++k) {
    const angle: number = turn * (k + 0.5) / STEPS;
    line.push(AutoMovieGeometrySolidVector.add(line[k]!, AutoMovieGeometrySolidVector.scale([0, AutoMovieGeometryMath.sin(angle), AutoMovieGeometryMath.cos(angle)], (0.008 + 0.001 * i) / STEPS)));
  }
  return line;
});

/** Sum over the lashes of the greatest distance from their pieces. */
function gapOf(lines: readonly (readonly AutoMovieVector3Tuple[])[], stride: number): number {
  return lines.reduce((sum: number, line): number => {
    let far: number = 0;
    for (let from: number = 0; from < STEPS; from += stride) {
      const [a, b] = [line[from]!, line[Math.min(STEPS, from + stride)]!];
      const way: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(b, a))!;
      for (let k: number = from + 1; k < Math.min(STEPS, from + stride); ++k)
        far = Math.max(far, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(line[k]!, a), way)));
    }
    return sum + far;
  }, 0);
}

/** Lashes that count how often a station is read. */
function counted(lines: AutoMovieVector3Tuple[][]): { readonly lines: AutoMovieVector3Tuple[][]; readonly take: () => number } {
  let reads: number = 0;
  return {
    lines: lines.map((line) => new Proxy(line, {
      get: (target, key, receiver): unknown => {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver) as unknown;
      },
    })),
    take: (): number => {
      const count: number = reads;
      reads = 0;
      return count;
    },
  };
}

test("the pieces of evenly bent lashes are the longest that hold, found without measuring one", (): void => {
  for (const gap of [0.00001, 0.00004, 0.0001, 0.0003]) {
    const plain = lashes(0.6, 0.9, 1.3);
    const { lines, take } = counted(plain);
    const stride: number = strideHumanLashes(lines, gap);
    assert.ok(take() <= (STEPS + 1) * lines.length);

    // The control: the search from the whole lash down measures every station for each stride.
    let longest: number = STEPS;
    while (longest > 1 && gapOf(plain, longest) > gap) --longest;
    assert.ok(gapOf(lines, stride) <= gap, `${stride} steps leave ${gapOf(lines, stride)} of ${gap}`);
    assert.ok(stride === longest || stride === longest - 1, `${stride} of ${longest} steps`);
  }
});

test("straight lashes take one piece, and one that turns in a corner still holds", (): void => {
  assert.equal(strideHumanLashes(lashes(0, 0), 1e-9), STEPS);
  const corner: AutoMovieVector3Tuple[] = Array.from({ length: STEPS + 1 }, (_, k): AutoMovieVector3Tuple =>
    [0, 0.0004 * Math.max(0, k - 11), 0.0004 * Math.min(k, 11)]);
  for (const gap of [0.0001, 0.0005, 0.002]) assert.ok(gapOf([corner], strideHumanLashes([corner], gap)) <= gap);
});

test("the stride reads each station once even beside coincident samples", () => {
  for (const n of [24, 48]) {
    const line: AutoMovieVector3Tuple[] = Array.from({ length: n + 1 }, (_, i) =>
      [0, 0.0002 * Math.max(0, n / 2 - i), 0.0002 * Math.max(0, i - n / 2 - 1)]);
    const reads = new Uint32Array(line.length);
    const observed = new Proxy(line, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[Number(key)]!;
        return Reflect.get(target, key, receiver);
      },
    });
    assert.equal(strideHumanLashes([observed], 0.00001), 1);
    assert.ok(reads.every((v) => v <= 1), JSON.stringify([...reads]));
  }
});
