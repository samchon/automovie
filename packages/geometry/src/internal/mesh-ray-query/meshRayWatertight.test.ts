import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieDetailedMeshRayCaster, IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createMeshRayCaster } from "./createMeshRayCaster";

/** The binary64 value times 2^64, exactly; every coordinate here is a multiple of 2^-64. */
function exact(value: number): bigint {
  const scaled: number = value * 2 ** 64;
  assert.ok(Number.isInteger(scaled));
  return BigInt(scaled);
}

/**
 * Original ordinals of the closed triangles the ray's exact line meets at
 * nonnegative travel, from the signs of the three edge volumes; a ray in a
 * triangle's plane meets none.
 */
function exactCrossings(positions: readonly number[], origin: readonly number[], direction: readonly number[]): number[] {
  const o: bigint[] = origin.map(exact);
  const d: bigint[] = direction.map(exact);
  const crossings: number[] = [];
  for (let t: number = 0; 9 * t < positions.length; ++t) {
    const p: bigint[][] = [0, 1, 2].map((k: number): bigint[] =>
      [0, 1, 2].map((axis: number): bigint => exact(positions[9 * t + 3 * k + axis]!) - o[axis]!));
    const cross = (u: bigint[], v: bigint[]): bigint[] =>
      [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const dot = (u: bigint[], v: bigint[]): bigint => u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
    const w: bigint[] = [dot(cross(p[1]!, p[2]!), d), dot(cross(p[2]!, p[0]!), d), dot(cross(p[0]!, p[1]!), d)];
    const sum: bigint = w[0]! + w[1]! + w[2]!;
    if (sum === 0n) continue;
    if (!w.every((x: bigint): boolean => sum > 0n ? x >= 0n : x <= 0n)) continue;
    // Travel has the sign of (a - o) . n over d . n, with n the triangle normal.
    const e1: bigint[] = p[1]!.map((x: bigint, axis: number): bigint => x - p[0]![axis]!);
    const e2: bigint[] = p[2]!.map((x: bigint, axis: number): bigint => x - p[0]![axis]!);
    const n: bigint[] = cross(e1, e2);
    const along: bigint = dot(p[0]!, n);
    const facing: bigint = dot(d, n);
    if (along === 0n || along > 0n === facing > 0n) crossings.push(t);
  }
  return crossings;
}

function meshOf(positions: number[]): IAutoMovieMesh {
  return { positions, indices: null, normals: null, uvs: null, skin: null };
}

// A closed tilted height field, (i, j, 3i + 5j + ((7i + 3j) mod 4)), two
// triangles per unit cell. Every interior vertex and edge is shared.
const SIDE: number = 8;
function height(i: number, j: number): number {
  return 3 * i + 5 * j + ((7 * i + 3 * j) % 4);
}
const FIELD: number[] = [];
for (let j: number = 0; j < SIDE; ++j)
  for (let i: number = 0; i < SIDE; ++i) {
    const corner = (a: number, b: number): number[] => [a, b, height(a, b)];
    FIELD.push(...corner(i, j), ...corner(i + 1, j), ...corner(i + 1, j + 1));
    FIELD.push(...corner(i, j), ...corner(i + 1, j + 1), ...corner(i, j + 1));
  }

describe("mesh ray watertightness", (): void => {
  test("rays through shared vertices and edges of a closed surface never pass through it", (): void => {
    const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(FIELD));
    const leaks: string[] = [];
    let crossing: number = 0;
    for (let j: number = 1; j < SIDE; ++j)
      for (let i: number = 1; i < SIDE; ++i)
        // The vertex, and points a quarter along its +x, +y and diagonal edges.
        for (const [x, y] of [[i, j], [i + 0.25, j], [i, j + 0.25], [i + 0.25, j + 0.25]] as const) {
          const z: number = x === i && y === j ? height(i, j)
            : x === i ? 0.75 * height(i, j) + 0.25 * height(i, j + 1)
            : y === j ? 0.75 * height(i, j) + 0.25 * height(i + 1, j)
            : 0.75 * height(i, j) + 0.25 * height(i + 1, j + 1);
          // Decimal origins are inexact in binary64, so each direction rounds.
          for (const [ox, oy] of [[0.1, 1.8], [7.3, 0.7], [3.9, 6.6], [-2.2, 9.1], [5.5, 5.5]] as const) {
            const origin: number[] = [ox, oy, 90];
            const direction: number[] = [x - ox, y - oy, z - 90];
            if (exactCrossings(FIELD, origin, direction).length === 0) continue;
            ++crossing;
            if (caster.nearestHit(origin, direction, Infinity) === null || !caster.blocked(origin, direction, Infinity))
              leaks.push(`${origin} -> ${direction}`);
          }
        }
    assert.ok(crossing > 900, `${crossing} crossing rays`);
    assert.deepEqual(leaks, []);
  });

  test("the minimal fan leak: a ray at the interior vertex (1, 1, 10)", (): void => {
    const fan: number[] = FIELD.filter((_: number, k: number): boolean => {
      const t: number = Math.floor(k / 9);
      return Math.floor(t / 2) % SIDE < 2 && Math.floor(t / 2 / SIDE) < 2;
    });
    assert.equal(fan.length, 8 * 9);
    const origin: number[] = [0.1, 1.8, 30];
    const direction: number[] = [1 - 0.1, 1 - 1.8, 10 - 30];
    assert.ok(exactCrossings(fan, origin, direction).length > 0);
    const hit = createMeshRayCaster(meshOf(fan)).nearestHit(origin, direction, Infinity);
    assert.ok(hit && nclose(hit.distance, Math.hypot(...direction), ulps(30, 64)), JSON.stringify(hit));
  });

  test("a ray aimed at a lone triangle's corner hits it through the hierarchy box", (): void => {
    // The box's corner coincides with the triangle's; an unpadded slab can
    // round its exit before the intersection's travel.
    for (const triangle of [[0, 0, 0, 1, 0, 6, 1, 1, 10], [0, 0, 0, 1, 1, 10, 0, 1, 8]]) {
      const origin: number[] = [-1, 1.4 - 1, 30];
      const direction: number[] = [1, -origin[1]!, -30];
      assert.ok(exactCrossings(triangle, origin, direction).length > 0);
      const travel: number | null = createMeshRayCaster(meshOf(triangle)).nearest(origin, direction, Infinity);
      assert.ok(travel !== null && nclose(travel, Math.hypot(...direction), ulps(30, 64)), `${triangle}: ${travel}`);
    }
    // The same aim at every corner of every cell's triangles, each alone.
    const misses: string[] = [];
    for (let t: number = 0; 9 * t < FIELD.length; ++t) {
      const triangle: number[] = FIELD.slice(9 * t, 9 * t + 9);
      const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(triangle));
      for (let k: number = 0; k < 3; ++k)
        for (const [ox, oy] of [[-1, 0.4], [9.7, 0.3], [0.1, 9.9], [4.6, -1.3]] as const) {
          const origin: number[] = [ox, oy, 90];
          const direction: number[] = [0, 1, 2].map((axis: number): number => triangle[3 * k + axis]! - origin[axis]!);
          if (exactCrossings(triangle, origin, direction).length === 0) continue;
          if (caster.nearest(origin, direction, Infinity) === null) misses.push(`${t}/${k} from ${origin}`);
        }
    }
    assert.deepEqual(misses, []);
  });

  test("rays that clear the boundary by a nanometre or more miss", (): void => {
    const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(FIELD));
    for (let j: number = 0; j <= SIDE; ++j)
      for (const gap of [1e-9, 1e-6, 1e-3]) {
        // Aim past the x = 0 edge at its own height, and past the y = SIDE edge.
        for (const [origin, target] of [
          [[-3.3, j + 0.1, 90], [-gap, j, height(0, Math.min(j, SIDE))]],
          [[j + 0.1, SIDE + 3.3, 90], [j, SIDE + gap, height(Math.min(j, SIDE), SIDE)]],
        ] as const) {
          const direction: number[] = [0, 1, 2].map((axis: number): number => target[axis]! - origin[axis]!);
          assert.deepEqual(exactCrossings(FIELD, origin, direction), []);
          assert.equal(caster.blocked(origin, direction, Infinity), false, `${origin} -> ${target}`);
        }
      }
  });

  test("coincident duplicates resolve to the lower ordinal in every query", (): void => {
    const triangles: number = FIELD.length / 9;
    // The duplicate layer reverses each triangle's winding.
    const twice: number[] = [...FIELD];
    for (let t: number = 0; t < triangles; ++t)
      twice.push(...FIELD.slice(9 * t, 9 * t + 3), ...FIELD.slice(9 * t + 6, 9 * t + 9), ...FIELD.slice(9 * t + 3, 9 * t + 6));
    const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(meshOf(twice));
    let ties: number = 0;
    for (let s: number = 0; s < 400; ++s) {
      const origin: number[] = [((s * 37) % 80) / 10, ((s * 53) % 80) / 10, 90];
      const target: number[] = [0.5 + ((s * 29) % 70) / 10, 0.5 + ((s * 41) % 70) / 10];
      const direction: number[] = [target[0]! - origin[0]!, target[1]! - origin[1]!, -90];
      const all = caster.allHits(origin, direction, Infinity);
      assert.ok(all.length >= 2);
      const nearest = caster.nearestHit(origin, direction, Infinity);
      const detailed = caster.nearestDetailed(origin, direction, Infinity);
      assert.ok(nearest && detailed);
      // A reversed duplicate may round its travel differently; equal travel
      // keeps the lower ordinal first.
      for (let i: number = 1; i < all.length; ++i) {
        const [a, b] = [all[i - 1]!, all[i]!];
        assert.ok(a.distance < b.distance || (a.distance === b.distance && a.triangle < b.triangle));
        if (a.distance === b.distance && b.triangle - a.triangle === triangles) ++ties;
      }
      assert.equal(nearest.triangle, all[0]!.triangle);
      assert.equal(detailed.triangle, all[0]!.triangle);
      assert.ok(Object.is(detailed.distance, all[0]!.distance));
    }
    assert.ok(ties > 100, `${ties} exact duplicate ties`);
  });
});
