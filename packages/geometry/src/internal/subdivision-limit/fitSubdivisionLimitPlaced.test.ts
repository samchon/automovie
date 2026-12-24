import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { makeRng } from "../test/engine/makeRng";
import type { ISeededPlacement } from "../test/engine/ISeededPlacement";
import { seededPlacement } from "../test/engine/seededPlacement";
import { fitSubdivisionLimit } from "./fitSubdivisionLimit";

interface ICage {
  readonly faces: number[][];
  readonly controls: IAutoMovieVector3[];
}

/** A closed ring of quads in which four meet at every corner. */
function ring(rng: () => number): ICage {
  const [long, short]: number[] = [9, 6];
  const id = (i: number, j: number): number => (i % long!) * short! + (j % short!);
  const controls: IAutoMovieVector3[] = [];
  const faces: number[][] = [];
  for (let i: number = 0; i < long!; ++i)
    for (let j: number = 0; j < short!; ++j) {
      const [turn, roll]: number[] = [(2 * Math.PI * i) / long!, (2 * Math.PI * j) / short!];
      const radius: number = 1 + 0.35 * Math.cos(roll!) + 0.1 * rng();
      controls.push({ x: radius * Math.cos(turn!), y: 0.35 * Math.sin(roll!) + 0.1 * rng(), z: radius * Math.sin(turn!) });
      faces.push([id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]);
    }
  return { faces, controls };
}

/** The skin of three cubes in an L, where three, four and five quads meet. */
function corner(rng: () => number): ICage {
  const cubes: number[][] = [[0, 0, 0], [1, 0, 0], [0, 1, 0]];
  const ids: Map<string, number> = new Map();
  const controls: IAutoMovieVector3[] = [];
  const faces: number[][] = [];
  const id = (p: number[]): number => {
    const key: string = p.join();
    if (!ids.has(key)) {
      ids.set(key, controls.length);
      controls.push({ x: p[0]! + 0.2 * rng(), y: p[1]! + 0.2 * rng(), z: p[2]! + 0.2 * rng() });
    }
    return ids.get(key)!;
  };
  for (const cube of cubes)
    for (let axis: number = 0; axis < 3; ++axis)
      for (const way of [0, 1]) {
        const beside: number[] = cube.map((n: number, k: number): number => (k === axis ? n + 2 * way - 1 : n));
        if (cubes.some((other: number[]): boolean => other.join() === beside.join())) continue;
        const [u, v]: number[] = [(axis + 1) % 3, (axis + 2) % 3];
        const loop: number[] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]: number[]): number => {
          const p: number[] = [...cube];
          p[axis]! += way;
          p[u!]! += s!;
          p[v!]! += t!;
          return id(p);
        });
        faces.push(way === 1 ? loop : loop.reverse());
      }
  return { faces, controls };
}

/**
 * The limit of every control of a closed quad cage. Where `n` quads meet, it is
 * `n²` times the control, four times each neighbour along an edge and once each
 * corner across a quad, over `n (n + 5)`.
 *
 * M. Halstead, M. Kass and T. DeRose, "Efficient, Fair Interpolation using
 * Catmull-Clark Surfaces", SIGGRAPH 1993.
 */
function limits(faces: readonly number[][], positions: readonly number[]): number[] {
  const count: number = positions.length / 3;
  return Array.from({ length: count }, (_: unknown, i: number): number[] => {
    const around: number[][] = faces.filter((face: number[]): boolean => face.includes(i));
    const n: number = around.length;
    return [0, 1, 2].map((axis: number): number => {
      let sum: number = n * n * positions[3 * i + axis]!;
      for (const face of around) {
        const k: number = face.indexOf(i);
        // Each edge belongs to two quads, so each of them gives half of its four.
        sum += 2 * (positions[3 * face[(k + 1) % 4]! + axis]! + positions[3 * face[(k + 3) % 4]! + axis]!);
        sum += positions[3 * face[(k + 2) % 4]! + axis]!;
      }
      return sum / (n * (n + 5));
    });
  }).flat();
}

function worst(a: readonly number[], b: readonly number[]): number {
  let most: number = 0;
  for (let i: number = 0; i < a.length; i += 3)
    most = Math.max(most, Math.hypot(a[i]! - b[i]!, a[i + 1]! - b[i + 1]!, a[i + 2]! - b[i + 2]!));
  return most;
}

const flat = (points: readonly IAutoMovieVector3[]): number[] =>
  points.flatMap(({ x, y, z }: IAutoMovieVector3): number[] => [x, y, z]);

describe("a subdivision fit that is turned, moved and sized", () => {
  test("puts the limits of a ring on its targets", () => {
    for (const seed of [1, 2, 3])
      for (const factor of [1e-3, 1, 1e3]) {
        const rng: () => number = makeRng(seed);
        const { faces, controls }: ICage = ring(rng);
        const { place, reach }: ISeededPlacement = seededPlacement(rng, factor);
        const targets: number[] = flat(controls.map(place));
        const { positions, residual } = fitSubdivisionLimit({ faces, targets });
        // The fit ends at 1e-10 of the extent, which is under 3; the rest is rounding.
        const bound: number = 3e-10 * factor + 1e-14 * (reach + 3 * factor);
        const miss: number = worst(limits(faces, positions), targets);
        assert.ok(miss <= bound, `seed ${seed}, size ${factor}: misses by ${miss}`);
        assert.ok(residual <= bound, `seed ${seed}, size ${factor}: tells ${residual}`);
      }
  });

  test("tells by how much it misses where three, four and five quads meet", () => {
    for (const seed of [1, 2, 3])
      for (const factor of [1e-3, 1, 1e3]) {
        const rng: () => number = makeRng(seed);
        const { faces, controls }: ICage = corner(rng);
        const { place, reach }: ISeededPlacement = seededPlacement(rng, factor);
        const targets: number[] = flat(controls.map(place));
        const { positions, residual } = fitSubdivisionLimit({ faces, targets });
        const miss: number = worst(limits(faces, positions), targets);
        const size: number = positions.reduce((most: number, value: number): number => Math.max(most, Math.abs(value)), reach);
        assert.ok(Math.abs(miss - residual) <= 1e-14 * size, `seed ${seed}, size ${factor}: ${residual} is told for ${miss}`);
        // It never ends worse than the targets themselves would do as controls.
        assert.ok(residual <= worst(limits(faces, targets), targets) + 1e-14 * size);
      }
  });
});
