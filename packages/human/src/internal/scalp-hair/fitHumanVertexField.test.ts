import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { fitHumanVertexFields } from "./fitHumanVertexFields";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitHumanVertexField } from "./fitHumanVertexField";
import { shadeHumanScalp } from "./shadeHumanScalp";

const CELL: number = 0.016;
const SIDE: number = 8;

/** A flat square of `SIDE` by `SIDE` cells, two triangles each. */
function sheet(): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j: number = 0; j <= SIDE; ++j)
    for (let i: number = 0; i <= SIDE; ++i) {
      positions.push(CELL * i, 0, CELL * j);
      if (i === SIDE || j === SIDE) continue;
      const v: number = (SIDE + 1) * j + i;
      indices.push(v, v + SIDE + 1, v + 1, v + 1, v + SIDE + 1, v + SIDE + 2);
    }
  return { positions, indices };
}

/** Read a field of the plane at barycentric weights. */
function over(
  { positions, indices }: ReturnType<typeof sheet>,
  field: (x: number, z: number) => number,
): (t: number, a: number, b: number, c: number) => number {
  return (t: number, a: number, b: number, c: number): number => {
    const at = (axis: number): number => a * positions[3 * indices[3 * t]! + axis]! +
      b * positions[3 * indices[3 * t + 1]! + axis]! + c * positions[3 * indices[3 * t + 2]! + axis]!;
    return field(at(0), at(2));
  };
}

test("a field that triangles can hold returns as it is", (): void => {
  const mesh: ReturnType<typeof sheet> = sheet();
  const plane = (x: number, z: number): number => 0.2 + 3 * x + 2 * z;
  const { values: fit } = fitHumanVertexField(mesh.positions, mesh.indices, 0.001, over(mesh, plane));
  // Samples at the centres of 23 x 23 parts miss a second moment by 1 / 1058.
  for (let v: number = 0; v < fit.length; ++v)
    assert.ok(Math.abs(fit[v]! - plane(mesh.positions[3 * v]!, mesh.positions[3 * v + 2]!)) < 1e-3);
});

test("a stripe narrower than a triangle keeps its light, wherever it runs", (): void => {
  const mesh: ReturnType<typeof sheet> = sheet();
  const point: number[] = [];
  const fitted: number[] = [];
  for (const shift of [0, 0.25, 0.5, 0.75]) {
    // Over a ground of 0.3 no value leaves the range, so nothing is clamped.
    const stripe = (x: number): number => 0.3 + 0.4 * Math.max(0, 1 - Math.abs(x - CELL * (3 + shift)) / 0.005);
    const { values } = fitHumanVertexField(mesh.positions, mesh.indices, 0.0005, over(mesh, stripe));
    const total = (read: (v: number) => number): number => {
      let sum: number = 0;
      for (const v of mesh.indices) sum += read(v) * CELL * CELL / 6;
      return sum / (SIDE * CELL);
    };
    fitted.push(total((v: number): number => values[v]!));
    point.push(total((v: number): number => stripe(mesh.positions[3 * v]!)));
  }
  // The stripe holds 0.4 of 5 mm. One value read at each vertex gives all of a cell or nothing.
  assert.ok(Math.max(...point) - Math.min(...point) > 0.4 * 0.015);
  // Samples 0.5 mm apart miss the stripe's three corners by less than 0.02 mm.
  for (const light of fitted) assert.ok(Math.abs(light - 0.3 * SIDE * CELL - 0.4 * 0.005) < 2e-5, `${light}`);
});

test("no vertex leaves the range of the field at an edge", (): void => {
  const mesh: ReturnType<typeof sheet> = sheet();
  const half = (x: number): number => x < CELL * 3.5 ? 0.6 : 0;
  const { values: fit } = fitHumanVertexField(mesh.positions, mesh.indices, 0.001, over(mesh, half));
  assert.equal(Math.max(...fit), 0.6);
  assert.equal(Math.min(...fit), 0);
});

test("both sides of a seam darken alike and skin away from the hair keeps its colour", (): void => {
  const { positions, indices }: ReturnType<typeof sheet> = sheet();
  // Cut the sheet in two along its middle.
  const middle: number = CELL * SIDE / 2;
  const copies: Map<number, number> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const right: boolean = [0, 1, 2].some((k: number): boolean => positions[3 * indices[i + k]!]! > middle + 1e-9);
    if (!right) continue;
    for (let k: number = i; k < i + 3; ++k) {
      const v: number = indices[k]!;
      if (Math.abs(positions[3 * v]! - middle) > 1e-9) continue;
      if (!copies.has(v)) copies.set(v, positions.push(positions[3 * v]!, 0, positions[3 * v + 2]!) / 3 - 1);
      indices[k] = copies.get(v)!;
    }
  }
  const colors: number[] = positions.map((): number => 0.5);
  const out: number[] = shadeHumanScalp(
    { positions, indices, normals: null, colors },
    ([x]: readonly [number, number, number]): number => Math.abs(x - middle) < CELL ? 0.4 : 1,
    (): number => 1,
  );
  assert.equal(copies.size, SIDE + 1);
  for (const [a, b] of copies) {
    assert.equal(out[3 * a], out[3 * b]);
    assert.ok(out[3 * a]! < 0.45);
  }
  assert.equal(out[0], 0.5);
});

test("shadeHumanScalp skips triangles outside hair AABB bounds and matches unbounded output", (): void => {
  const { positions, indices }: ReturnType<typeof sheet> = sheet();
  // Add 100 distant body triangles 1 metre away from the sheet.
  const farPositions: number[] = [...positions];
  const farIndices: number[] = [...indices];
  const baseV: number = positions.length / 3;
  for (let i: number = 0; i < 100; ++i) {
    const v: number = baseV + 3 * i;
    farPositions.push(1.0 + 0.01 * i, -1.0, 0, 1.0 + 0.01 * i + 0.05, -1.0, 0, 1.0 + 0.01 * i, -0.95, 0);
    farIndices.push(v, v + 1, v + 2);
  }
  const colors: number[] = farPositions.map((): number => 0.8);
  const bounds: readonly [number, number, number, number, number, number] = [0, -0.01, 0, CELL * SIDE, 0.01, CELL * SIDE];
  let boundedReachCalls: number = 0;
  let boundedCoverCalls: number = 0;
  let unboundedReachCalls: number = 0;
  const reachBody = ([x, y]: readonly [number, number, number]): number =>
    y > -0.5 && x >= 0 && x <= CELL * 3 ? 0.5 : 1;
  const coverBody = ([x, y]: readonly [number, number, number]): number =>
    y > -0.5 && x >= 0 && x <= CELL * 3 ? 0.7 : 0;
  const boundedReach = Object.assign(
    (p: readonly [number, number, number]): number => {
      ++boundedReachCalls;
      return reachBody(p);
    },
    { bounds },
  );
  const boundedCover = Object.assign(
    (p: readonly [number, number, number]): number => {
      ++boundedCoverCalls;
      return coverBody(p);
    },
    { bounds },
  );
  const unboundedReach = (p: readonly [number, number, number]): number => {
    ++unboundedReachCalls;
    return reachBody(p);
  };
  const unboundedCover = Object.assign(
    (p: readonly [number, number, number]): number => coverBody(p),
    { bounds: [-10, -10, -10, 10, 10, 10] as const },
  );
  const bounded: number[] = shadeHumanScalp(
    { positions: farPositions, indices: farIndices, normals: null, colors },
    boundedReach,
    (): number => 1,
    { cover: boundedCover, factors: [0.3, 0.2, 0.1] },
  );
  const unbounded: number[] = shadeHumanScalp(
    { positions: farPositions, indices: farIndices, normals: null, colors },
    unboundedReach,
    (): number => 1,
    { cover: unboundedCover, factors: [0.3, 0.2, 0.1] },
  );
  assert.equal(bounded.length, unbounded.length);
  for (let i: number = 0; i < bounded.length; ++i)
    assert.ok(Math.abs(bounded[i]! - unbounded[i]!) < 1e-12, `mismatch at ${i}: ${bounded[i]} vs ${unbounded[i]}`);
  // The 100 distant 50 mm triangles would add 100 * (20 * 20 + 3) = 40,300 calls each without AABB pruning.
  assert.ok(
    boundedReachCalls * 5 < unboundedReachCalls,
    `expected AABB pruning to skip distant triangles (${boundedReachCalls} vs ${unboundedReachCalls})`,
  );
  assert.equal(boundedCoverCalls, boundedReachCalls);
  // Positive control: a scalp vertex inside bounds receives both shadow and hair tint.
  assert.ok(bounded[0]! < 0.3);
});

test("Read bone weights once per shadowed scalp vertex and skip distant skin", (): void => {
  for (const count of [8, 16]) {
    const positions: number[] = [];
    const indices: number[] = [];
    for (let i: number = 0; i < count; ++i) {
      const x: number = i * 0.01;
      positions.push(x, 0, 0, x + 0.001, 0, 0, x, 0, 0.001);
      indices.push(3 * i, 3 * i + 1, 3 * i + 2);
    }
    // Two copies of one triangle use the same physical vertices and different colours.
    positions.push(...positions.slice(0, 9));
    indices.push(3 * count, 3 * count + 1, 3 * count + 2);
    const colors: number[] = positions.map((_, i) => i < 9 ? 0.5 : 1);
    const mesh = { positions, indices, normals: null, colors };
    const bounds = [-0.001, -0.001, -0.001, 0.002, 0.001, 0.002] as const;
    const shadow = Object.assign(() => 0.5, { bounds });
    const cover = Object.assign(() => 0.25, { bounds });
    const reads: number[] = [];
    const out = shadeHumanScalp(mesh, shadow, (v) => {
      reads.push(v);
      return 0.5;
    }, { cover, factors: [0.25, 0.25, 0.25] });
    assert.deepEqual(reads, [0, 1, 2]);
    for (let i: number = 0; i < out.length; ++i) {
      const own: number = colors[i]!;
      const expected: number = i < 9 || i >= 9 * count ? 0.75 * (own + 0.25 * (0.25 - own)) : own;
      assert.ok(Math.abs(out[i]! - expected) <= 0.005 * own);
    }
    reads.length = 0;
    const clear = shadeHumanScalp(mesh, () => 1, (v) => { reads.push(v); return 1; });
    assert.deepEqual(clear, colors);
    assert.deepEqual(reads, []);
  }
});

test("Report unresolved hair field solves and share only common triangle preparation", (): void => {
  for (const count of [8, 16]) {
    const positions: number[] = [];
    const indices: number[] = [];
    for (let i: number = 0; i < count + 2; ++i) {
      positions.push(i * 0.001, 0, i % 2 * 1e-11);
      if (i < count) indices.push(i, i + 1, i + 2);
    }
    const findings: IHumanAppearanceFinding[] = [];
    // Keep the full strip active. A short prefix alone can converge before
    // the iteration budget of the entire mesh is spent.
    const reach = ([x]: readonly [number, number, number]): number => x < 0.002 ? 0 : 0.75;
    const [strip, clear] = fitHumanVertexFields(positions, indices, 0.0025, 2, (t, a, b, c, _active, out) => {
      const x: number = a * positions[3 * t]! + b * positions[3 * (t + 1)]! + c * positions[3 * (t + 2)]!;
      out[0] = 1 - reach([x, 0, 0]);
      out[1] = 0;
    });
    assert.ok(strip!.residual !== null && strip!.residual > 1e-5);
    assert.equal(clear!.residual, null);
    const colors = shadeHumanScalp({ positions, indices, normals: null }, reach, () => 1, undefined, findings);
    assert.deepEqual(colors, Array.from(strip!.values).flatMap((v) => [1 - v, 1 - v, 1 - v]));
    assert.ok(colors.every(Number.isFinite));
    assert.equal(findings.length, 1);
    assert.equal(findings[0]!.path, "hair.shadow");
    assert.ok(findings[0]!.reason.includes(`residual ${strip!.residual}`));
  }
});

test("Share only common hair field triangle preparation", (): void => {
  for (const count of [8, 16]) {
    const { positions, indices } = sheet();
    let reads: number = 0;
    const mesh = new Proxy(positions, {
      get(target, key) {
        if (key !== "length") ++reads;
        return Reflect.get(target, key);
      },
    });
    const solve = (...fields: ((t: number) => number)[]) => {
      reads = 0;
      return fitHumanVertexFields(mesh, indices.slice(0, 3 * count), CELL, fields.length,
        (t, _a, _b, _c, _active, out) => {
          fields.forEach((field, i) => { out[i] = field(t); });
        });
    };
    const all = (t: number): number => (1 + t) / count;
    const [full] = solve(all);
    const once: number = reads;
    assert.deepEqual(solve(all, all), [full, full]);
    assert.equal(reads, once);
    for (const overlap of [0, 2, count / 2]) {
      const left = (t: number): number => t < count / 2 + overlap ? 1 : 0;
      const right = (t: number): number => t >= count / 2 - overlap ? all(t) : 0;
      const expected = [solve(left)[0], solve(right)[0]];
      assert.deepEqual(solve(left, right), expected);
      assert.equal(reads, once);
    }
  }
});
