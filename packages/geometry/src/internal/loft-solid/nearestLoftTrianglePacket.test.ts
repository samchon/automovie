import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { finishLoftSolidReading } from "./finishLoftSolidReading";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { nearestLoftTrianglePacket } from "./nearestLoftTrianglePacket";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { prepareLoftTriangleCoeffs } from "./prepareLoftTriangleCoeffs";
import { pruneLoftComposition } from "./pruneLoftComposition";
import { readLoftSolid } from "./readLoftSolid";
import { sumTriangleDipoles } from "./sumTriangleDipoles";

function ball(center: AutoMovieVector3Tuple, radius: number, detail: number): ILoftSolid {
  const [x, y, z] = center;
  return prepareLoftSolid({
    detail,
    rows: Array.from({ length: 11 }, (_, i) => {
      const level: number = (Math.PI * (i + 1)) / 12;
      const wide: number = radius * Math.sin(level);
      return Array.from({ length: 24 }, (_, j): AutoMovieVector3Tuple => [
        x + wide * Math.cos((Math.PI * j) / 12),
        y - radius * Math.cos(level),
        z + wide * Math.sin((Math.PI * j) / 12),
      ]);
    }),
  });
}

function bruteForceNearest(
  solid: ILoftSolid,
  x: number,
  y: number,
  z: number,
  limit: number,
): { readonly nearest: number; readonly best: number; readonly s1: number; readonly s2: number } {
  const reach: number = (limit > 0 ? limit : 0) + solid.rise;
  const limit2: number = reach * reach;
  const { positions, triangles } = solid;
  const triCount: number = triangles.length / 3;
  let best: number = limit2;
  let nearest: number = -1;
  let s1: number = 0;
  let s2: number = 0;
  for (let k: number = 0; k < triCount; ++k) {
    const a: number = 3 * triangles[3 * k]!;
    const b: number = 3 * triangles[3 * k + 1]!;
    const c: number = 3 * triangles[3 * k + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const ux: number = positions[b]! - ax;
    const uy: number = positions[b + 1]! - ay;
    const uz: number = positions[b + 2]! - az;
    const vx: number = positions[c]! - ax;
    const vy: number = positions[c + 1]! - ay;
    const vz: number = positions[c + 2]! - az;
    const px: number = x - ax;
    const py: number = y - ay;
    const pz: number = z - az;
    const uu: number = ux * ux + uy * uy + uz * uz;
    const uv: number = ux * vx + uy * vy + uz * vz;
    const vv: number = vx * vx + vy * vy + vz * vz;
    const pu: number = px * ux + py * uy + pz * uz;
    const pv: number = px * vx + py * vy + pz * vz;
    const area: number = uu * vv - uv * uv;
    let s: number = area > 0 ? (vv * pu - uv * pv) / area : -1;
    let t: number = area > 0 ? (uu * pv - uv * pu) / area : -1;
    if (s < 0 || t < 0 || s + t > 1) {
      const e1: number = uu > 0 ? Math.min(1, Math.max(0, pu / uu)) : 0;
      const e2: number = vv > 0 ? Math.min(1, Math.max(0, pv / vv)) : 0;
      const ww: number = uu - 2 * uv + vv;
      const e3: number = ww > 0 ? Math.min(1, Math.max(0, (uu - uv + pv - pu) / ww)) : 0;
      const d1: number = e1 * e1 * uu - 2 * e1 * pu;
      const d2: number = e2 * e2 * vv - 2 * e2 * pv;
      const f3: number = 1 - e3;
      const d3: number =
        f3 * f3 * uu + 2 * f3 * e3 * uv + e3 * e3 * vv - 2 * f3 * pu - 2 * e3 * pv;
      if (d1 <= d2 && d1 <= d3) {
        s = e1;
        t = 0;
      } else if (d2 <= d3) {
        s = 0;
        t = e2;
      } else {
        s = f3;
        t = e3;
      }
    }
    const qx: number = px - s * ux - t * vx;
    const qy: number = py - s * uy - t * vy;
    const qz: number = pz - s * uz - t * vz;
    const d: number = qx * qx + qy * qy + qz * qz;
    if (d >= limit2 || d > best || (d === best && nearest >= 0 && k >= nearest)) continue;
    best = d;
    nearest = k;
    s1 = s;
    s2 = t;
  }
  return { nearest, best, s1, s2 };
}

function buildClusterSolid(remoteMultiplier: number): {
  readonly solid: ILoftSolid;
  readonly nearTriangleCount: number;
} {
  const nearCount: number = 16;
  const remoteCount: number = 64 * remoteMultiplier;
  const makeTriangles = (
    count: number,
    offsetFn: (i: number) => readonly [number, number, number],
  ): { readonly positions: Float64Array; readonly normals: Float64Array; readonly triangles: number[] } => {
    const positions: Float64Array = new Float64Array(count * 9);
    const normals: Float64Array = new Float64Array(count * 9);
    const triangles: number[] = new Array<number>(count * 3);
    for (let i: number = 0; i < count; ++i) {
      const [bx, by, bz] = offsetFn(i);
      const p: number = 9 * i;
      positions[p] = bx;
      positions[p + 1] = by;
      positions[p + 2] = bz;
      positions[p + 3] = bx + 0.1;
      positions[p + 4] = by;
      positions[p + 5] = bz;
      positions[p + 6] = bx;
      positions[p + 7] = by + 0.1;
      positions[p + 8] = bz;
      for (let k: number = 0; k < 3; ++k) {
        normals[p + 3 * k + 2] = 1;
        triangles[3 * i + k] = 3 * i + k;
      }
    }
    return { positions, normals, triangles };
  };

  // Build near and remote subtrees independently so doubling remote geometry
  // keeps the exact same near BVH topology beneath a single root node.
  const nearRaw = makeTriangles(nearCount, (i) => [i * 0.15, 0, 0]);
  const remoteRaw = makeTriangles(remoteCount, (i) => [500 + i * 0.5, 500, 500]);
  const nearTree = buildTriangleHierarchy(nearRaw.positions, nearRaw.triangles);
  const remoteTree = buildTriangleHierarchy(remoteRaw.positions, remoteRaw.triangles);

  const nearNodeCount: number = nearTree.nodes.length / 2;
  const remoteNodeCount: number = remoteTree.nodes.length / 2;
  const totalNodes: number = 1 + nearNodeCount + remoteNodeCount;
  const nodes: Int32Array = new Int32Array(2 * totalNodes);
  const bounds: Float64Array = new Float64Array(6 * totalNodes);

  // Root node 0 -> children: near subtree at node 1, remote subtree at node 1 + nearNodeCount.
  const nearNodeBase: number = 1;
  const remoteNodeBase: number = 1 + nearNodeCount;
  nodes[0] = nearNodeBase;
  nodes[1] = remoteNodeBase;
  for (let a: number = 0; a < 3; ++a) {
    bounds[a] = Math.min(nearTree.bounds[a]!, remoteTree.bounds[a]!);
    bounds[a + 3] = Math.max(nearTree.bounds[a + 3]!, remoteTree.bounds[a + 3]!);
  }
  for (let i: number = 0; i < nearNodeCount; ++i) {
    const dst: number = nearNodeBase + i;
    const first: number = nearTree.nodes[2 * i]!;
    const second: number = nearTree.nodes[2 * i + 1]!;
    nodes[2 * dst] = second > 0 ? first + nearNodeBase : first;
    nodes[2 * dst + 1] = second > 0 ? second + nearNodeBase : second;
    for (let k: number = 0; k < 6; ++k) bounds[6 * dst + k] = nearTree.bounds[6 * i + k]!;
  }
  for (let i: number = 0; i < remoteNodeCount; ++i) {
    const dst: number = remoteNodeBase + i;
    const first: number = remoteTree.nodes[2 * i]!;
    const second: number = remoteTree.nodes[2 * i + 1]!;
    nodes[2 * dst] = second > 0 ? first + remoteNodeBase : first + nearCount;
    nodes[2 * dst + 1] = second > 0 ? second + remoteNodeBase : second;
    for (let k: number = 0; k < 6; ++k) bounds[6 * dst + k] = remoteTree.bounds[6 * i + k]!;
  }

  const nearVerts: number = nearRaw.positions.length / 3;
  const positions: Float64Array = new Float64Array(nearRaw.positions.length + remoteRaw.positions.length);
  positions.set(nearRaw.positions, 0);
  positions.set(remoteRaw.positions, nearRaw.positions.length);
  const normals: Float64Array = new Float64Array(nearRaw.normals.length + remoteRaw.normals.length);
  normals.set(nearRaw.normals, 0);
  normals.set(remoteRaw.normals, nearRaw.normals.length);
  const total: number = nearCount + remoteCount;
  const ordered: Int32Array = new Int32Array(total * 3);
  ordered.set(nearTree.triangles, 0);
  for (let i: number = 0; i < remoteTree.triangles.length; ++i)
    ordered[nearTree.triangles.length + i] = remoteTree.triangles[i]! + nearVerts;

  const charts: Float64Array = new Float64Array(total * 6);
  const triangleCoeffs: Float64Array = new Float64Array(total * 16);
  for (let k: number = 0; k < total; ++k) {
    const a: number = 3 * ordered[3 * k]!;
    const b: number = 3 * ordered[3 * k + 1]!;
    const c: number = 3 * ordered[3 * k + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const ux: number = positions[b]! - ax;
    const uy: number = positions[b + 1]! - ay;
    const uz: number = positions[b + 2]! - az;
    const vx: number = positions[c]! - ax;
    const vy: number = positions[c + 1]! - ay;
    const vz: number = positions[c + 2]! - az;
    const uu: number = ux * ux + uy * uy + uz * uz;
    const uv: number = ux * vx + uy * vy + uz * vz;
    const vv: number = vx * vx + vy * vy + vz * vz;
    const o: number = k << 4;
    triangleCoeffs[o] = ax;
    triangleCoeffs[o + 1] = ay;
    triangleCoeffs[o + 2] = az;
    triangleCoeffs[o + 3] = ux;
    triangleCoeffs[o + 4] = uy;
    triangleCoeffs[o + 5] = uz;
    triangleCoeffs[o + 6] = vx;
    triangleCoeffs[o + 7] = vy;
    triangleCoeffs[o + 8] = vz;
    triangleCoeffs[o + 9] = uu;
    triangleCoeffs[o + 10] = uv;
    triangleCoeffs[o + 11] = vv;
    triangleCoeffs[o + 12] = uu * vv - uv * uv;
    triangleCoeffs[o + 13] = uu - 2 * uv + vv;
    triangleCoeffs[o + 14] = uu - uv;
  }
  return {
    nearTriangleCount: nearCount,
    solid: {
      positions,
      normals,
      triangles: ordered,
      charts,
      period: 0,
      detail: 0.1,
      rise: 0,
      nodes,
      bounds,
      dipoles: new Float64Array(totalNodes * 16),
      triangleCoeffs,
    },
  };
}

function planarFaces(
  bx: number, by: number, cx: number, cy: number, ax: number = 0, ay: number = 0,
): ILoftComposition.IPart[] {
  const positions: Float64Array = Float64Array.of(ax, ay, 0, bx, by, 0, cx, cy, 0);
  const hierarchy: ReturnType<typeof buildTriangleHierarchy> = buildTriangleHierarchy(positions, [0, 1, 2]);
  const prepared: Float64Array = prepareLoftTriangleCoeffs(positions, hierarchy.triangles);
  return [prepared, undefined].map((triangleCoeffs): ILoftComposition.IPart => ({
    type: "part", name: "face", root: 0, frame: null,
    solid: {
      ...hierarchy, positions, triangleCoeffs, rise: 0, period: 0, detail: 1,
      normals: Float64Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1),
      charts: new Float64Array(6), dipoles: new Float64Array(7),
    },
  }));
}

describe("nearestLoftTrianglePacket", (): void => {
  test("reuses its own winning hint without changing the projection", (): void => {
    const solid: ILoftSolid = ball([0, 0, 0], 10, 1.5);
    const first: Float64Array = new Float64Array(3);
    const next: Float64Array = new Float64Array(3);
    const hint: number = nearestLoftTriangle({ solid, root: 0 }, 10, 0, 0, Infinity, first);
    assert.ok(hint >= 0);
    assert.equal(nearestLoftTriangle({ solid, root: 0, hint }, 10, 0, 0, Infinity, next), hint);
    assert.deepEqual(next, first);
  });

  test("subtracts original coordinates before rounding a translated edge", (): void => {
    const gap: number = powerOfTwo(-55);
    for (const part of planarFaces(-1, 1, 1, -1, 1, 0)) {
      // The nearest edge lies on x + y = 0. The offset from A alone
      // cannot distinguish this point from the origin.
      const ids: Int32Array = new Int32Array(2);
      const best: Float64Array = new Float64Array(2);
      nearestLoftTrianglePacket(
        part, [-gap, -gap], [0, 0], [0, 0], [gap / 2, gap], 2, ids, best,
        new Float64Array(2), new Float64Array(2),
      );
      assert.deepEqual(Array.from(ids), [-1, 0]);
      assert.equal(best[1], gap * gap / 2);
      assert.equal(nearestLoftTriangle(part, -gap, 0, 0, gap / 2, new Float64Array(3)), -1);
    }
  });

  test("finds an interior point despite an overflowing edge difference", (): void => {
    const edge: number = powerOfTwo(1023);
    for (const part of planarFaces(edge, 0, -edge, 1, -edge, 0)) {
      const single: Float64Array = new Float64Array(3);
      assert.equal(nearestLoftTriangle(part, 0, 0.25, 1, 2, single), 0);
      assert.equal(single[0], 1);
      assert.equal(single[1], 0.5);
      assert.equal(single[2], 0.25);
    }
  });

  test("keeps a signed residual smaller than the error in rounded shares", (): void => {
    const limit: number = powerOfTwo(-540);
    const single: Float64Array = new Float64Array(3);
    for (const part of planarFaces(3, 0, 0, 1))
      for (const x of [0.21, 0.83])
        for (const z of [0, limit / 4]) {
          const nearest: number = nearestLoftTriangle(part, x, 0.125, z, limit, single);
          assert.equal(nearest, 0);
          const reading: ReturnType<typeof finishLoftSolidReading> = finishLoftSolidReading(
            part, x, 0.125, z, nearest, single[0]!, single[1]!, single[2]!, 0,
          );
          assert.equal(reading?.distance, z);
        }
  });

  test("compares a rounded edge against the distance to its supporting line", (): void => {
    const unit: number = powerOfTwo(64);
    const single: Float64Array = new Float64Array(3);
    const ids: Int32Array = new Int32Array(2);
    const best: Float64Array = new Float64Array(2);
    const s: Float64Array = new Float64Array(2);
    const t: Float64Array = new Float64Array(2);
    for (const [b, x, y] of [
      [3, 0.9999999999999999, 0.6666666666666669],
      [1, 0.03124999999999999, 0.9687500000000001],
      [1, 0.06249999999999998, 0.9375000000000003],
    ] as const) {
      // In this quadrant the closest line is x + b y = b. These inputs
      // lie on the 2^-64 grid, so its signed offset loses no bits.
      const delta: number = Number(
        BigInt(x * unit) + BigInt(b) * (BigInt(y * unit) - BigInt(unit)),
      ) / unit;
      const squared: number = delta * delta / (1 + b * b);
      for (const part of planarFaces(b, 0, 0, 1)) {
        const limits: number[] = [Number.EPSILON / 16, Number.EPSILON];
        nearestLoftTrianglePacket(part, [x, x], [y, y], [0, 0], limits, 2, ids, best, s, t);
        assert.deepEqual(Array.from(ids), [-1, 0]);
        assert.equal(nearestLoftTriangle(part, x, y, 0, limits[0]!, single), -1);
        assert.equal(nearestLoftTriangle(part, x, y, 0, limits[1]!, single), 0);
        assert.ok(Math.abs(single[0]! - squared) <= Number.EPSILON * squared);
        assert.deepEqual(Array.from(single), [best[1], s[1], t[1]]);
      }
    }
  });

  test("recovers exact interior shares between nearly parallel edges", (): void => {
    const single: Float64Array = new Float64Array(3);
    const ids: Int32Array = new Int32Array(1);
    const best: Float64Array = new Float64Array(1);
    const s: Float64Array = new Float64Array(1);
    const t: Float64Array = new Float64Array(1);
    for (const exponent of [20, 24, 25, 26, 30]) {
      const height: number = powerOfTwo(-exponent);
      for (const part of planarFaces(1, 1, 1, 1 + height))
        for (const [u, v] of [[9, 9], [1, 18], [17, 5]] as const) {
          const x: number = (u + v) / 32;
          const y: number = x + height * v / 32;
          const limit: number = height / 32;
          assert.equal(nearestLoftTriangle(part, x, y, 0, limit, single), 0);
          assert.equal(single[0], 0);
          assert.equal(single[1], u / 32);
          assert.equal(single[2], v / 32);
          nearestLoftTrianglePacket(part, [x], [y], [0], [limit], 1, ids, best, s, t);
          assert.equal(ids[0], 0);
          assert.deepEqual(Array.from(single), [best[0], s[0], t[0]]);
        }
    }
  });

  test("preserves strict reach and signed distances across unnormalized squares", () => {
    const positions: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
    const hierarchy = buildTriangleHierarchy(positions, [0, 1, 2]);
    const prepared: Float64Array = prepareLoftTriangleCoeffs(positions, hierarchy.triangles);
    for (const triangleCoeffs of [prepared, undefined]) {
      const solid: ILoftSolid = {
        ...hierarchy, positions, triangleCoeffs, rise: 0, period: 0, detail: 1,
        normals: Float64Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1),
        charts: new Float64Array(6), dipoles: new Float64Array(7),
      };
      const part: ILoftComposition.IPart = { type: "part", name: "face", solid, root: 0, frame: null };
      const side: Float64Array = new Float64Array(5).fill(0.25);
      const ids: Int32Array = new Int32Array(5);
      const best: Float64Array = new Float64Array(5);
      const s1: Float64Array = new Float64Array(5);
      const s2: Float64Array = new Float64Array(5);
      for (const exponent of [-545, -540, -538, -537, -536, -533, -520, -512, -511, 0, 500, 512, 515, 530]) {
        const r: number = powerOfTwo(exponent);
        const zs: number[] = [r / 2, 0.875 * r, r, 1.25 * r, 2 * r];
        const limits: number[] = [r, r, r, r, Infinity];
        nearestLoftTrianglePacket(part, side, side, zs, limits, 5, ids, best, s1, s2);
        assert.deepEqual(Array.from(ids), [0, 0, -2, -2, 0]);
        for (const i of [0, 1, 4]) {
          const z: number = zs[i]!;
          const hit: Float64Array = new Float64Array(3);
          assert.equal(nearestLoftTriangle(part, 0.25, 0.25, z, limits[i]!, hit), 0);
          assert.deepEqual(Array.from(hit), [best[i], s1[i], s2[i]]);
          for (const sign of [0, 1]) {
            const reading = finishLoftSolidReading(
              part, 0.25, 0.25, z, 0, hit[0]!, hit[1]!, hit[2]!, sign,
            );
            assert.equal(reading?.distance, sign ? -z : z);
          }
        }
      }
    }
  });

  test("leaves the saved leaf list when a nonzero displacement squares to zero", () => {
    const reach: number = powerOfTwo(-500);
    const step: number = powerOfTwo(-545);
    const y: number = reach - step / 2;
    // At the origin only the first leaf is in reach. Moving by one step
    // toward the second makes that leaf closer than the first.
    const positions: Float64Array = Float64Array.of(
      0, y, 0, 0, y, step, 0, y + step, 0,
      reach, 0, 0, reach, 0, step, reach, step, 0,
    );
    const triangles: Int32Array = Int32Array.of(0, 1, 2, 3, 4, 5);
    const nodes: Int32Array = Int32Array.of(1, 2, 0, -1, 1, -1);
    const bounds: Float64Array = Float64Array.of(
      0, 0, 0, reach, y + step, step,
      0, y, 0, 0, y + step, step,
      reach, 0, 0, reach, step, step,
    );
    for (const triangleCoeffs of [prepareLoftTriangleCoeffs(positions, triangles), undefined]) {
      const solid: ILoftSolid = {
        positions, nodes, triangles, bounds, triangleCoeffs, rise: 0, period: 0, detail: step,
        normals: new Float64Array(18), charts: new Float64Array(12), dipoles: new Float64Array(21),
      };
      const part: ILoftComposition.IPart = {
        type: "part", name: "leaves", solid, root: 0, frame: null, leaves: Int32Array.of(1),
        middle: { x: 0, y: 0, z: 0, turns: 0 }, reach,
      };
      const single: Float64Array = new Float64Array(3);
      assert.equal(nearestLoftTriangle(part, step, 0, 0, reach, single), 1);
      const ids: Int32Array = new Int32Array(2);
      const best: Float64Array = new Float64Array(2);
      nearestLoftTrianglePacket(
        part, [0, step], [0, 0], [0, 0], [reach, reach], 2, ids, best,
        new Float64Array(2), new Float64Array(2),
      );
      assert.deepEqual(Array.from(ids), [0, 1]);
      assert.deepEqual(Array.from(best), [y * y, (reach - step) * (reach - step)]);
      assert.equal(single[0], best[1]);
    }
  });

  test("keeps an interior projection across unequal edge exponents", () => {
    const u: number = powerOfTwo(-290);
    const v: number = powerOfTwo(-248);
    const positions: Float64Array = Float64Array.of(0, 0, 0, u, 0, 0, 0, v, 0);
    const hierarchy = buildTriangleHierarchy(positions, [0, 1, 2]);
    const prepared: Float64Array = prepareLoftTriangleCoeffs(positions, hierarchy.triangles);
    for (const triangleCoeffs of [prepared, undefined]) {
      const solid: ILoftSolid = {
        ...hierarchy, positions, triangleCoeffs, rise: 0, period: 0, detail: u,
        normals: Float64Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1),
        charts: new Float64Array(6), dipoles: new Float64Array(7),
      };
      const part: ILoftComposition.IPart = { type: "part", name: "face", solid, root: 0, frame: null };
      const q: number = u / 4;
      const single: Float64Array = new Float64Array(3);
      assert.equal(nearestLoftTriangle(part, q, v / 4, q, 1.25 * q, single), 0);
      assert.deepEqual(Array.from(single), [q * q, 0.25, 0.25]);
      const ids: Int32Array = new Int32Array(1);
      const best: Float64Array = new Float64Array(1);
      const s1: Float64Array = new Float64Array(1);
      const s2: Float64Array = new Float64Array(1);
      nearestLoftTrianglePacket(part, [q], [v / 4], [q], [Infinity], 1, ids, best, s1, s2);
      assert.deepEqual([ids[0], best[0], s1[0], s2[0]], [0, ...single]);
    }
  });

  test("keeps the strict limit and inside retry when the squared reach vanishes", () => {
    const positions: Float64Array = Float64Array.of(
      0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1,
      1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1,
    );
    const hierarchy = buildTriangleHierarchy(positions, [
      0, 2, 1, 1, 2, 4, 3, 5, 6, 5, 7, 6, 0, 1, 3, 1, 5, 3,
      2, 6, 4, 6, 7, 4, 0, 3, 2, 3, 6, 2, 1, 4, 5, 4, 7, 5,
    ]);
    const limit: number = powerOfTwo(-540);
    const prepared: Float64Array = prepareLoftTriangleCoeffs(positions, hierarchy.triangles);
    for (const triangleCoeffs of [prepared, undefined]) {
      const solid: ILoftSolid = {
        ...hierarchy, positions, triangleCoeffs, rise: 0, period: 0, detail: 1,
        normals: new Float64Array(24), charts: new Float64Array(16),
        dipoles: sumTriangleDipoles(positions, hierarchy.triangles, hierarchy.nodes),
      };
      const part: ILoftComposition.IPart = { type: "part", name: "cube", solid, root: 0, frame: null };
      assert.equal(readLoftSolid(part, 0.5, 0.5, 0.5, limit)?.distance, -0.5);
      const near: ILoftComposition | null = pruneLoftComposition(part, 0.25, 0.25, 0, 0, limit);
      assert.ok(near?.type === "part" && near.root !== null);
      const ids: Int32Array = new Int32Array(4);
      const best: Float64Array = new Float64Array(4);
      const s1: Float64Array = new Float64Array(4);
      const s2: Float64Array = new Float64Array(4);
      const side: Float64Array = new Float64Array(4).fill(0.25);
      nearestLoftTrianglePacket(
        part, side, side, [0, -limit / 2, -limit, -2 * limit], new Float64Array(4).fill(limit),
        4, ids, best, s1, s2,
      );
      assert.ok(ids[0]! >= 0);
      assert.equal(ids[1], ids[0]);
      assert.deepEqual(Array.from(ids.slice(2)), [-2, -2]);
      assert.equal(nearestLoftTriangle(near, 0.25, 0.25, 0, limit, new Float64Array(3)), ids[0]);
    }
  });

  test("uses the scalar reach for mixed limits and discards unordered projections", () => {
    const source: ILoftSolid = buildClusterSolid(1).solid;
    const xs: number[] = [0, NaN, 0, 0, 0, 0, 0, 0];
    const ys: Float64Array = new Float64Array(xs.length);
    const zs: Float64Array = new Float64Array(xs.length).fill(0.125);
    const limits: number[] = [1, Infinity, NaN, -Infinity, -1, -0, 0, Infinity];
    const ids: Int32Array = new Int32Array(xs.length);
    const best: Float64Array = new Float64Array(xs.length);
    const s1: Float64Array = new Float64Array(xs.length);
    const s2: Float64Array = new Float64Array(xs.length);
    const single: Float64Array = new Float64Array(3);
    for (const triangleCoeffs of [source.triangleCoeffs, undefined]) {
      const solid: ILoftSolid = { ...source, triangleCoeffs, rise: 0.25 };
      const part: ILoftComposition.IPart = { type: "part", name: "patch", solid, root: 0, frame: null };
      for (const x of [0.025, 0.075]) {
        xs[0] = x;
        nearestLoftTrianglePacket(part, xs, ys, zs, limits, xs.length, ids, best, s1, s2);
        for (let i: number = 0; i < xs.length; ++i) {
          const id: number = nearestLoftTriangle(part, xs[i]!, 0, zs[i]!, limits[i]!, single);
          assert.equal(id, i === 1 ? -1 : 0);
          assert.equal(ids[i], id);
          assert.deepEqual([best[i], s1[i], s2[i]], Array.from(single));
        }
        assert.deepEqual([best[1], s1[1], s2[1]], [Infinity, 0, 0]);
      }
    }
  });

  test("preserves representable projections when fourth powers leave the binary64 range", () => {
    for (const scale of [1e-90, 1e80]) {
      const positions: Float64Array = Float64Array.of(0, 0, 0, scale, 0, 0, 0, scale, 0);
      const hierarchy = buildTriangleHierarchy(positions, [0, 1, 2]);
      const prepared: Float64Array = prepareLoftTriangleCoeffs(positions, hierarchy.triangles);
      for (const triangleCoeffs of [prepared, undefined]) {
        const solid: ILoftSolid = {
          ...hierarchy, positions, triangleCoeffs, rise: 0, period: 0, detail: scale,
          normals: Float64Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1),
          charts: new Float64Array(6), dipoles: new Float64Array(7),
        };
        const part: ILoftComposition.IPart = { type: "part", name: "face", solid, root: 0, frame: null };
        const q: number = scale / 4;
        const single: Float64Array = new Float64Array(3);
        assert.equal(nearestLoftTriangle(part, q, q, q, Infinity, single), 0);
        // Dropping z lands strictly inside the right triangle.
        assert.deepEqual(Array.from(single), [q * q, 0.25, 0.25]);
        const ids: Int32Array = new Int32Array(2);
        const best: Float64Array = new Float64Array(2);
        const s1: Float64Array = new Float64Array(2);
        const s2: Float64Array = new Float64Array(2);
        nearestLoftTrianglePacket(part, [q, q], [q, q], [q, q], [scale, q], 2, ids, best, s1, s2);
        assert.deepEqual(Array.from(ids), [0, -2]);
        assert.deepEqual([best[0], s1[0], s2[0]], Array.from(single));
        assert.deepEqual([best[1], s1[1], s2[1]], [q * q, 0, 0]);
        assert.equal(nearestLoftTriangle(part, q, q, 1, Infinity, single), 0);
        assert.deepEqual(Array.from(single), [1, 0.25, 0.25]);
      }
    }
  });

  test("prunes individual projections inside a leaf and keeps equal-distance candidates", (): void => {
    const { solid } = buildClusterSolid(1);
    let projections: number = 0;
    const tracked: ILoftSolid = {
      ...solid,
      triangleCoeffs: new Proxy(solid.triangleCoeffs!, {
        get(target, key): unknown {
          if (typeof key === "string" && Number(key) % 16 === 12) ++projections;
          return Reflect.get(target, key, target);
        },
      }),
    };
    const part: Pick<ILoftComposition.IPart, "solid" | "root"> = { solid: tracked, root: 0 };
    const single: Float64Array = new Float64Array(3);
    const first: number = nearestLoftTriangle(part, 0, 0, 0.125, 1, single);
    assert.equal(first, 0);
    assert.deepEqual(Array.from(single), [0.015625, 0, 0]);
    assert.equal(projections, 1);
    const ids: Int32Array = new Int32Array(2);
    const distances: Float64Array = new Float64Array(2);
    nearestLoftTrianglePacket(
      part, [0, 0.15], [0, 0], [0.125, 0.125], [1, 1], 2, ids, distances,
      new Float64Array(2), new Float64Array(2), [0, 1],
    );
    assert.deepEqual(Array.from(ids), [0, 1]);
    assert.deepEqual(Array.from(distances), [0.015625, 0.015625]);
    assert.equal(projections, 3);

    // Coincident triangles in the same leaf. The higher hint must lose.
    const duplicate: Float64Array = solid.triangleCoeffs!.slice();
    duplicate.copyWithin(16, 0, 16);
    const tied: ILoftSolid = { ...solid, triangleCoeffs: duplicate, triangles: solid.triangles.slice() };
    tied.triangles.copyWithin(3, 0, 3);
    nearestLoftTrianglePacket(
      { solid: tied, root: 0, hint: 1 }, [0, -0], [0, 0], [0.125, 0.125], [1, 1], 2, ids, distances,
      new Float64Array(2), new Float64Array(2),
    );
    assert.deepEqual(Array.from(ids), [0, 0]);
    assert.deepEqual(Array.from(distances), [0.015625, 0.015625]);
  });

  test("shares the root across divergent unbounded queries and preserves each scalar witness", (): void => {
    const { solid } = buildClusterSolid(8);
    let rootVisits: number = 0;
    const tracked: ILoftSolid = {
      ...solid,
      nodes: new Proxy(solid.nodes, {
        get(target, key): unknown {
          if (key === "0") ++rootVisits;
          return Reflect.get(target, key, target);
        },
      }),
    };
    const n: number = 33;
    const xs: number[] = Array.from({ length: n }, (_, i) => i % 2 ? 500 + i : 0.05 * i);
    const ys: number[] = xs.map((_, i) => i % 2 ? 500 : 0);
    const limits: number[] = xs.map(() => Infinity);
    const ids: Int32Array = new Int32Array(n);
    const best: Float64Array = new Float64Array(n);
    const s1: Float64Array = new Float64Array(n);
    const s2: Float64Array = new Float64Array(n);
    nearestLoftTrianglePacket({ solid: tracked, root: 0 }, xs, ys, ys, limits, n, ids, best, s1, s2);
    for (let q: number = 0; q < n; ++q) {
      const expected = bruteForceNearest(solid, xs[q]!, ys[q]!, ys[q]!, Infinity);
      assert.deepEqual({ nearest: ids[q], best: best[q], s1: s1[q], s2: s2[q] }, expected);
    }
    assert.equal(rootVisits, 2);
  });

  test("matches brute-force and single-query IDs, shares, Object.is distance bits, misses, tangencies, and signed readings", (): void => {
    const solid: ILoftSolid = ball([0, 0, 0], 10, 1.5);
    const part: ILoftComposition.IPart = { type: "part", name: "sphere", solid, frame: null, root: 0 };
    // Exact surface vertex tangency, near exterior, near interior, deep inside no-hit retry,
    // strict root miss (-2), and unbounded fallback (Infinity).
    const v0x: number = solid.positions[0]!;
    const v0y: number = solid.positions[1]!;
    const v0z: number = solid.positions[2]!;
    const queries: readonly (readonly [number, number, number, number])[] = [
      [v0x, v0y, v0z, 2],
      [10.2, 0.4, -0.3, 3],
      [9.4, 0.2, 0.1, 3],
      [0, 0, 0, 1],
      [40, 0, 0, 2],
      [8.5, 4.1, 2.2, 4],
      [10.0, 0, 0, Infinity],
    ];
    const n: number = queries.length;
    const xs: Float64Array = Float64Array.from(queries, (q) => q[0]);
    const ys: Float64Array = Float64Array.from(queries, (q) => q[1]);
    const zs: Float64Array = Float64Array.from(queries, (q) => q[2]);
    const limits: Float64Array = Float64Array.from(queries, (q) => q[3]);
    const outNearest: Int32Array = new Int32Array(n);
    const outBest: Float64Array = new Float64Array(n);
    const outS1: Float64Array = new Float64Array(n);
    const outS2: Float64Array = new Float64Array(n);
    const singleOut: Float64Array = new Float64Array(3);

    nearestLoftTrianglePacket(
      { ...part, hint: 0 },
      xs,
      ys,
      zs,
      limits,
      n,
      outNearest,
      outBest,
      outS1,
      outS2,
    );

    for (let q: number = 0; q < n; ++q) {
      const [x, y, z, lim] = queries[q]!;
      const singleId: number = nearestLoftTriangle(part, x, y, z, lim, singleOut);
      assert.equal(outNearest[q], singleId);
      const brute = bruteForceNearest(solid, x, y, z, lim);
      if (singleId === -2) {
        assert.equal(brute.nearest, -1);
      } else {
        assert.ok(Object.is(outBest[q], singleOut[0]));
        assert.ok(Object.is(outS1[q], singleOut[1]));
        assert.ok(Object.is(outS2[q], singleOut[2]));
        assert.equal(outNearest[q], brute.nearest);
        assert.ok(Object.is(outBest[q], brute.best));
        assert.ok(Object.is(outS1[q], brute.s1));
        assert.ok(Object.is(outS2[q], brute.s2));
      }

      const packetReading = finishLoftSolidReading(
        part,
        x,
        y,
        z,
        outNearest[q]!,
        outBest[q]!,
        outS1[q]!,
        outS2[q]!,
      );
      const refReading = readLoftSolid(part, x, y, z, lim);
      assert.deepEqual(packetReading, refReading);
    }
  });

  test("does zero triangle evaluations on root miss, <= 1 per candidate per query with hint, and no extra leaf reads when doubling remote geometry", (): void => {
    const runTracked = (
      solid: ILoftSolid,
      xs: readonly number[],
      ys: readonly number[],
      zs: readonly number[],
      limits: readonly number[],
      hint: number,
    ): { readonly triEvals: Map<number, number>; readonly totalTriEvals: number } => {
      const rawCoeffs: Float64Array = solid.triangleCoeffs!;
      const triEvals: Map<number, number> = new Map();
      let totalTriEvals: number = 0;
      const proxiedCoeffs: Float64Array = new Proxy(rawCoeffs, {
        get(target: Float64Array, prop: string | symbol): unknown {
          if (typeof prop === "string") {
            const idx: number = Number(prop);
            if (Number.isInteger(idx) && idx >= 0 && (idx & 15) === 0) {
              const tri: number = idx >> 4;
              triEvals.set(tri, (triEvals.get(tri) ?? 0) + 1);
              ++totalTriEvals;
            }
          }
          return Reflect.get(target, prop, target);
        },
      });
      const trackedSolid: ILoftSolid = { ...solid, triangleCoeffs: proxiedCoeffs };
      const n: number = xs.length;
      nearestLoftTrianglePacket(
        { solid: trackedSolid, root: 0, hint },
        xs,
        ys,
        zs,
        limits,
        n,
        new Int32Array(n),
        new Float64Array(n),
        new Float64Array(n),
        new Float64Array(n),
      );
      return { triEvals, totalTriEvals };
    };

    const singleCluster = buildClusterSolid(1);
    const doubledCluster = buildClusterSolid(2);

    // 1. Root miss -> 0 triangle evaluations even with a valid hint.
    const missRun = runTracked(singleCluster.solid, [-100, -101], [0, 0], [0, 0], [1, 1], 0);
    assert.equal(missRun.totalTriEvals, 0);

    // 2. Single-query with hint -> each triangle evaluated at most once (hint never double-evaluated).
    const singleRun = runTracked(singleCluster.solid, [0.05], [0.02], [0.01], [0.5], 0);
    for (const count of singleRun.triEvals.values()) assert.ok(count <= 1);

    // 3. Packet query on near cluster -> doubling provably remote geometry adds 0 extra triangle/leaf reads
    //    and touches zero remote triangles.
    const packetX: readonly number[] = [0.05, 0.2, 0.35, 0.5];
    const packetY: readonly number[] = [0.02, 0.02, 0.02, 0.02];
    const packetZ: readonly number[] = [0.01, 0.01, 0.01, 0.01];
    const packetLim: readonly number[] = [0.5, 0.5, 0.5, 0.5];
    const near1 = runTracked(singleCluster.solid, packetX, packetY, packetZ, packetLim, 0);
    const near2 = runTracked(doubledCluster.solid, packetX, packetY, packetZ, packetLim, 0);
    assert.equal(near2.totalTriEvals, near1.totalTriEvals);
    for (const [tri, count] of near2.triEvals) {
      assert.ok(tri < doubledCluster.nearTriangleCount);
      assert.ok(count <= packetX.length);
    }
  });

  test("isolates scratch frames under reentrant ArrayLike getter queries against a second tree", () => {
    const outerSolid: ILoftSolid = ball([0, 0, 0], 1, 0.2);
    const innerSolid: ILoftSolid = ball([12, -5, 4], 1.5, 0.2);
    const outerPart: Pick<ILoftComposition.IPart, "solid" | "root"> = { solid: outerSolid, root: 0 };
    const innerPart: Pick<ILoftComposition.IPart, "solid" | "root"> = { solid: innerSolid, root: 0 };

    const ox: readonly number[] = [1.05, 0.95, 0.0, -1.02];
    const oy: readonly number[] = [0.1, -0.1, 1.04, 0.05];
    const oz: readonly number[] = [0.0, 0.15, -0.05, 0.02];
    const olim: readonly number[] = [0.5, 0.5, 0.5, 0.5];

    const ix: readonly number[] = [13.6, 12.0, 10.4];
    const iy: readonly number[] = [-5.0, -3.4, -5.1];
    const iz: readonly number[] = [4.0, 4.1, 3.9];
    const ilim: readonly number[] = [0.6, 0.6, 0.6];

    // Reference isolated runs.
    const refON = new Int32Array(ox.length);
    const refOB = new Float64Array(ox.length);
    const refOS1 = new Float64Array(ox.length);
    const refOS2 = new Float64Array(ox.length);
    nearestLoftTrianglePacket(outerPart, ox, oy, oz, olim, ox.length, refON, refOB, refOS1, refOS2);

    const refIN = new Int32Array(ix.length);
    const refIB = new Float64Array(ix.length);
    const refIS1 = new Float64Array(ix.length);
    const refIS2 = new Float64Array(ix.length);
    nearestLoftTrianglePacket(innerPart, ix, iy, iz, ilim, ix.length, refIN, refIB, refIS1, refIS2);

    // Reentrant run: reading outer xs[1] triggers a nested packet query on innerPart.
    const gotIN = new Int32Array(ix.length);
    const gotIB = new Float64Array(ix.length);
    const gotIS1 = new Float64Array(ix.length);
    const gotIS2 = new Float64Array(ix.length);
    let nestedCalls: number = 0;
    const reentrantXs: ArrayLike<number> = {
      length: ox.length,
      get 0(): number { return ox[0]!; },
      get 1(): number {
        ++nestedCalls;
        nearestLoftTrianglePacket(innerPart, ix, iy, iz, ilim, ix.length, gotIN, gotIB, gotIS1, gotIS2);
        return ox[1]!;
      },
      get 2(): number { return ox[2]!; },
      get 3(): number { return ox[3]!; },
    };

    const gotON = new Int32Array(ox.length);
    const gotOB = new Float64Array(ox.length);
    const gotOS1 = new Float64Array(ox.length);
    const gotOS2 = new Float64Array(ox.length);
    nearestLoftTrianglePacket(outerPart, reentrantXs, oy, oz, olim, ox.length, gotON, gotOB, gotOS1, gotOS2);

    assert.equal(nestedCalls, 1);
    assert.deepEqual(gotON, refON);
    assert.deepEqual(gotOB, refOB);
    assert.deepEqual(gotOS1, refOS1);
    assert.deepEqual(gotOS2, refOS2);
    assert.deepEqual(gotIN, refIN);
    assert.deepEqual(gotIB, refIB);
    assert.deepEqual(gotIS1, refIS1);
    assert.deepEqual(gotIS2, refIS2);
  });
});
