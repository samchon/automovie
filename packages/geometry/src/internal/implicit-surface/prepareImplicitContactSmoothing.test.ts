import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IImplicitContactRings } from "./IImplicitContactRings";
import { buildImplicitContactRings } from "./buildImplicitContactRings";
import { prepareImplicitContactSmoothing } from "./prepareImplicitContactSmoothing";
import { weldImplicitRegionVertices } from "./weldImplicitRegionVertices";

const SIZE: number = 13;
const STEP: number = 0.01;
const WELDED: number = 6;

interface ISheet {
  readonly positions: number[];
  readonly indices: Int32Array;
  readonly rings: IImplicitContactRings;
  at(i: number, j: number): number[];
}

function buildSheet(): ISheet {
  const positions: number[] = [];
  for (let j: number = 0; j < SIZE; ++j)
    for (let i: number = 0; i < SIZE; ++i)
      positions.push(i * STEP, j * STEP, 0);
  for (let j: number = 0; j < SIZE; ++j)
    positions.push(WELDED * STEP, j * STEP, 0);
  const id = (i: number, j: number, right: boolean): number =>
    i === WELDED && right ? SIZE * SIZE + j : j * SIZE + i;
  const triangles: number[] = [];
  for (let j: number = 0; j + 1 < SIZE; ++j)
    for (let i: number = 0; i + 1 < SIZE; ++i) {
      const right: boolean = i === WELDED;
      const a: number = id(i, j, right);
      const b: number = id(i + 1, j, right);
      const c: number = id(i, j + 1, right);
      const d: number = id(i + 1, j + 1, right);
      triangles.push(a, b, d, a, d, c);
    }
  const vertexCount: number = positions.length / 3;
  const vertices: Int32Array = Int32Array.from(
    { length: vertexCount },
    (_: unknown, v: number): number => v,
  );
  const indices: Int32Array = Int32Array.from(triangles);
  const weld: Int32Array = weldImplicitRegionVertices(positions, vertexCount);
  const rings: IImplicitContactRings = buildImplicitContactRings(
    positions,
    vertices,
    indices,
    weld,
  );
  return {
    positions,
    indices,
    rings,
    at: (i: number, j: number): number[] =>
      i === WELDED ? [j * SIZE + i, SIZE * SIZE + j] : [j * SIZE + i],
  };
}

function maxDihedralDegrees(
  positions: ArrayLike<number>,
  shifts: ReadonlyMap<number, readonly [number, number, number]>,
  indices: Int32Array,
): number {
  const corner = (v: number): [number, number, number] => {
    const d = shifts.get(v);
    return [
      positions[3 * v]! + (d?.[0] ?? 0),
      positions[3 * v + 1]! + (d?.[1] ?? 0),
      positions[3 * v + 2]! + (d?.[2] ?? 0),
    ];
  };
  const faceCount: number = indices.length / 3;
  const normals: [number, number, number][] = [];
  const edgeFace: Map<string, number[]> = new Map();
  for (let f: number = 0; f < faceCount; ++f) {
    const a: number = indices[3 * f]!;
    const b: number = indices[3 * f + 1]!;
    const c: number = indices[3 * f + 2]!;
    const pa = corner(a);
    const pb = corner(b);
    const pc = corner(c);
    const ux: number = pb[0] - pa[0];
    const uy: number = pb[1] - pa[1];
    const uz: number = pb[2] - pa[2];
    const vx: number = pc[0] - pa[0];
    const vy: number = pc[1] - pa[1];
    const vz: number = pc[2] - pa[2];
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const len: number = Math.hypot(nx, ny, nz) || 1;
    normals.push([nx / len, ny / len, nz / len]);
    for (const [u, w] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const key: string = u < w ? `${u}:${w}` : `${w}:${u}`;
      const list: number[] | undefined = edgeFace.get(key);
      if (list === undefined) edgeFace.set(key, [f]);
      else list.push(f);
    }
  }
  let worst: number = 0;
  for (const faces of edgeFace.values()) {
    if (faces.length !== 2) continue;
    const n0 = normals[faces[0]!]!;
    const n1 = normals[faces[1]!]!;
    const cos: number = Math.min(
      1,
      Math.max(-1, n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]),
    );
    const angle: number = Math.acos(cos) * (180 / Math.PI);
    if (angle > worst) worst = angle;
  }
  return worst;
}

function runSmooth(
  smoother: ReturnType<typeof prepareImplicitContactSmoothing>,
  positions: ArrayLike<number>,
  entries: readonly (readonly [number, number, number, number])[],
  seamLimit: (v: number) => number = (): number => Infinity,
  excessAt: (v: number, x: number, y: number, z: number) => number = (): number =>
    -1,
): Map<number, [number, number, number]> {
  const placed: Int32Array = new Int32Array(positions.length / 3);
  const moves: number[] = [0, 0, 0];
  const activeVerts: number[] = [];
  for (const [v, dx, dy, dz] of entries) {
    placed[v] = moves.length;
    moves.push(dx, dy, dz);
    activeVerts.push(v);
  }
  const emitted: number[] = [];
  smoother(positions, placed, moves, activeVerts, seamLimit, excessAt, emitted);
  const out: Map<number, [number, number, number]> = new Map();
  for (const v of emitted) {
    const o: number = placed[v]!;
    assert.ok(o > 0);
    out.set(v, [moves[o]!, moves[o + 1]!, moves[o + 2]!]);
  }
  return out;
}

function turn(
  axis: readonly [number, number, number],
  angle: number,
): IAutoMovieQuaternion {
  const len: number = Math.hypot(axis[0], axis[1], axis[2]);
  const s: number = Math.sin(angle / 2) / len;
  return {
    x: (axis[0] * s),
    y: (axis[1] * s),
    z: (axis[2] * s),
    w: Math.cos(angle / 2),
  };
}

function rotate(
  q: IAutoMovieQuaternion,
  p: readonly [number, number, number],
): [number, number, number] {
  const tx: number = 2 * (q.y * p[2] - q.z * p[1]);
  const ty: number = 2 * (q.z * p[0] - q.x * p[2]);
  const tz: number = 2 * (q.x * p[1] - q.y * p[0]);
  return [
    p[0] + q.w * tx + (q.y * tz - q.z * ty),
    p[1] + q.w * ty + (q.z * tx - q.x * tz),
    p[2] + q.w * tz + (q.x * ty - q.y * tx),
  ];
}

describe("prepareImplicitContactSmoothing", (): void => {
  test("leaves the mesh untouched when no vertex was displaced", (): void => {
    const sheet: ISheet = buildSheet();
    const smoother = prepareImplicitContactSmoothing(sheet.rings);
    const out = runSmooth(smoother, sheet.positions, []);
    assert.equal(out.size, 0);
  });

  test("grades a sharp contact cliff across the boundary belt while preserving exits and UV welds", (): void => {
    const sheet: ISheet = buildSheet();
    const smoother = prepareImplicitContactSmoothing(sheet.rings);
    const push: number = 0.0294;
    const rawEntries: [number, number, number, number][] = [];
    const rawMap: Map<number, [number, number, number]> = new Map();
    for (const j of [5, 6, 7])
      for (const i of [5, 6, 7])
        for (const v of sheet.at(i, j)) {
          rawEntries.push([v, 0, 0, -push]);
          rawMap.set(v, [0, 0, -push]);
        }
    const smoothed = runSmooth(smoother, sheet.positions, rawEntries);
    assert.ok(smoothed.size > rawEntries.length);
    for (const [v] of rawEntries) {
      const d = smoothed.get(v);
      assert.ok(d !== undefined);
      assert.ok(-d[2] >= push - 1e-12, `contact vertex ${v} retreated: ${d[2]}`);
    }
    for (let j: number = 0; j < SIZE; ++j) {
      const [original, copy] = sheet.at(WELDED, j);
      assert.deepEqual(smoothed.get(original!), smoothed.get(copy!));
    }
    for (const v of smoothed.keys()) {
      const x: number = sheet.positions[3 * v]!;
      const y: number = sheet.positions[3 * v + 1]!;
      assert.ok(
        x > 0 && y > 0 && x < (SIZE - 1) * STEP && y < (SIZE - 1) * STEP,
        `border vertex ${v} moved`,
      );
    }
    const rawDihedral: number = maxDihedralDegrees(
      sheet.positions,
      rawMap,
      sheet.indices,
    );
    const smoothDihedral: number = maxDihedralDegrees(
      sheet.positions,
      smoothed,
      sheet.indices,
    );
    assert.ok(
      smoothDihedral < rawDihedral - 10,
      `expected dihedral drop >= 10 deg, got ${rawDihedral} -> ${smoothDihedral}`,
    );
  });

  test("backs off belt vertices continuously against a partner obstacle field", (): void => {
    const sheet: ISheet = buildSheet();
    const smoother = prepareImplicitContactSmoothing(sheet.rings);
    const rawEntries: [number, number, number, number][] = [];
    for (const j of [5, 6, 7])
      for (const i of [5, 6, 7])
        for (const v of sheet.at(i, j)) rawEntries.push([v, 0, 0, -0.02]);
    // Obstacle forbids belt vertices at x >= 0.08 from dropping below z = -0.004.
    const readings: Map<number, number> = new Map();
    const excessAt = (v: number, x: number, _y: number, z: number): number => {
      readings.set(v, (readings.get(v) ?? 0) + 1);
      return x >= 0.075 ? -0.004 - z : -1;
    };
    const smoothed = runSmooth(
      smoother,
      sheet.positions,
      rawEntries,
      undefined,
      excessAt,
    );
    // Both ends of the way, and at most three shares of a field that is linear along it.
    const most: number = Math.max(...readings.values());
    assert.ok(most > 2 && most <= 5, `${most} readings of one vertex`);
    for (const [v, d] of smoothed) {
      const px: number = sheet.positions[3 * v]!;
      const py: number = sheet.positions[3 * v + 1]!;
      const pz: number = sheet.positions[3 * v + 2]!;
      if (px >= 0.075)
        assert.ok(
          excessAt(v, px + d[0], py + d[1], pz + d[2]) <= 1e-12,
          `belt vertex ${v} crossed obstacle: z=${pz + d[2]}`,
        );
    }
  });

  test("remains 1-Lipschitz across smooth contact onset without boundary jumps", (): void => {
    const sheet: ISheet = buildSheet();
    const smoother = prepareImplicitContactSmoothing(sheet.rings);
    const delta: number = 1e-4;
    let previous: Map<number, [number, number, number]> | undefined;
    for (let step: number = 0; step <= 20; ++step) {
      const entries: [number, number, number, number][] = [];
      for (const v of sheet.at(5, 6)) entries.push([v, 0, 0, -0.01]);
      if (step > 0)
        for (const v of sheet.at(6, 6)) entries.push([v, 0, 0, -step * delta]);
      const current = runSmooth(smoother, sheet.positions, entries);
      if (previous !== undefined) {
        const allVerts: Set<number> = new Set([
          ...previous.keys(),
          ...current.keys(),
        ]);
        for (const v of allVerts) {
          const a = previous.get(v) ?? [0, 0, 0];
          const b = current.get(v) ?? [0, 0, 0];
          const jump: number = Math.hypot(
            b[0] - a[0],
            b[1] - a[1],
            b[2] - a[2],
          );
          assert.ok(
            jump <= delta + 1e-12,
            `vertex ${v} jumped ${jump} m on step ${step} (limit ${delta} m)`,
          );
        }
      }
      previous = current;
    }
  });

  test("commutes with rigid motions and reflections", (): void => {
    const sheet: ISheet = buildSheet();
    const smoother = prepareImplicitContactSmoothing(sheet.rings);
    const entries: [number, number, number, number][] = [];
    for (const [i, j] of [
      [5, 5],
      [6, 5],
      [6, 6],
    ] as const)
      for (const v of sheet.at(i, j)) entries.push([v, 0.002, -0.001, -0.006]);
    const reference = runSmooth(smoother, sheet.positions, entries);
    const q: IAutoMovieQuaternion = turn([1, 2, 3], 0.65);
    const shift: [number, number, number] = [0.4, -0.3, 0.2];
    const movedPos: number[] = [];
    for (let k: number = 0; k < sheet.positions.length; k += 3) {
      const p = rotate(q, [
        sheet.positions[k]!,
        sheet.positions[k + 1]!,
        sheet.positions[k + 2]!,
      ]);
      movedPos.push(p[0] + shift[0], p[1] + shift[1], p[2] + shift[2]);
    }
    const movedEntries: [number, number, number, number][] = entries.map(
      ([v, dx, dy, dz]): [number, number, number, number] => {
        const d = rotate(q, [dx, dy, dz]);
        return [v, d[0], d[1], d[2]];
      },
    );
    const rotated = runSmooth(smoother, movedPos, movedEntries);
    assert.deepEqual([...rotated.keys()], [...reference.keys()]);
    for (const [v, d] of reference) {
      const expected = rotate(q, d);
      const got = rotated.get(v)!;
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Math.abs(got[k]! - expected[k]!) <= 1e-14);
    }

    // Explicit improper reflection (negate X axis) transforms output shifts identically.
    const reflectedPos: number[] = [];
    for (let k: number = 0; k < sheet.positions.length; k += 3) {
      reflectedPos.push(-sheet.positions[k]!, sheet.positions[k + 1]!, sheet.positions[k + 2]!);
    }
    const reflectedEntries: [number, number, number, number][] = entries.map(
      ([v, dx, dy, dz]): [number, number, number, number] => [v, -dx, dy, dz],
    );
    const reflected = runSmooth(smoother, reflectedPos, reflectedEntries);
    assert.deepEqual([...reflected.keys()], [...reference.keys()]);
    for (const [v, d] of reference) {
      const got = reflected.get(v)!;
      assert.ok(Math.abs(got[0] + d[0]) <= 1e-14);
      assert.ok(Math.abs(got[1] - d[1]) <= 1e-14);
      assert.ok(Math.abs(got[2] - d[2]) <= 1e-14);
    }
  });

  test("obeys the maximum principle, preserves exits and seam caps, and stays 1-Lipschitz on curved and opposing normals", (): void => {
    const sheet: ISheet = buildSheet();
    const smoother = prepareImplicitContactSmoothing(sheet.rings);
    const delta: number = 1e-4;
    const tilt: number = Math.PI / 6; // 30 degrees between neighbouring exit normals
    let previous: Map<number, [number, number, number]> | undefined;
    for (let step: number = 0; step <= 20; ++step) {
      const entries: [number, number, number, number][] = [];
      const peak: number = 0.01;
      const flank: number = step * delta;
      // Keep peak fixed while perturbing only the tilted neighbour from 0 -> 20 * delta.
      for (const v of sheet.at(5, 6)) entries.push([v, 0, 0, -peak]);
      if (flank > 0)
        for (const v of sheet.at(6, 6))
          entries.push([
            v,
            flank * Math.sin(tilt),
            0,
            -flank * Math.cos(tilt),
          ]);
      const current = runSmooth(smoother, sheet.positions, entries);
      // Require nonempty output, outward exit projection at pressed sources, and at least one moved belt vertex.
      assert.ok(current.size > entries.length);
      for (const v of sheet.at(5, 6)) {
        const d = current.get(v);
        assert.ok(d !== undefined && -d[2] >= peak - 1e-12);
      }
      if (flank > 0) {
        for (const v of sheet.at(6, 6)) {
          const d = current.get(v);
          assert.ok(
            d !== undefined &&
              d[0] * Math.sin(tilt) - d[2] * Math.cos(tilt) >= flank - 1e-12,
          );
        }
      }
      const beltVertex: number = sheet.at(7, 6)[0]!;
      const beltShift = current.get(beltVertex);
      assert.ok(beltShift !== undefined && Math.hypot(beltShift[0], beltShift[1], beltShift[2]) > 0);
      for (const [v, d] of current) {
        const mag: number = Math.hypot(d[0], d[1], d[2]);
        assert.ok(
          mag <= peak + 1e-12,
          `vertex ${v} exceeded max input magnitude on step ${step}: ${mag} > ${peak}`,
        );
      }
      if (previous !== undefined) {
        const allVerts: Set<number> = new Set([
          ...previous.keys(),
          ...current.keys(),
        ]);
        for (const v of allVerts) {
          const a = previous.get(v) ?? [0, 0, 0];
          const b = current.get(v) ?? [0, 0, 0];
          const jump: number = Math.hypot(
            b[0] - a[0],
            b[1] - a[1],
            b[2] - a[2],
          );
          assert.ok(
            jump <= delta + 1e-12,
            `vertex ${v} jumped ${jump} m on step ${step} (limit ${delta} m)`,
          );
        }
      }
      previous = current;
    }

    // Opposing normals cancel cleanly at the midpoint belt vertex without NaN or blow-up.
    const opposingEntries: [number, number, number, number][] = [
      ...sheet.at(4, 6).map((v): [number, number, number, number] => [v, 0, 0, 0.01]),
      ...sheet.at(8, 6).map((v): [number, number, number, number] => [v, 0, 0, -0.01]),
    ];
    const opposing = runSmooth(smoother, sheet.positions, opposingEntries);
    for (const [, d] of opposing) {
      assert.ok(d.every(Number.isFinite));
      assert.ok(Math.hypot(d[0], d[1], d[2]) <= 0.01 + 1e-12);
    }
    const midShift = opposing.get(sheet.at(6, 6)[0]!) ?? [0, 0, 0];
    assert.ok(Math.hypot(midShift[0], midShift[1], midShift[2]) <= 1e-12);

    // Seam geodesic budget caps belt displacements strictly to the vertex budget.
    const seamCap: number = 0.002;
    const capped = runSmooth(
      smoother,
      sheet.positions,
      sheet.at(5, 6).map((v): [number, number, number, number] => [v, 0, 0, -0.02]),
      (v) => (sheet.at(5, 6).includes(v) ? Infinity : seamCap),
    );
    for (const [v, d] of capped)
      if (!sheet.at(5, 6).includes(v))
        assert.ok(Math.hypot(d[0], d[1], d[2]) <= seamCap + 1e-12);
  });
});
