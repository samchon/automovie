import assert from "node:assert/strict";

import { AutoMovieGeometryHermitePatch, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanHead } from "./IHumanHead";
import { layHumanHead } from "./layHumanHead";

type Point = AutoMovieVector3Tuple;
type Surface = (u: number, v: number) => Point;

const SITES = HUMAN_HEAD_SITES.landmarks;
const RAILS = [
  ["glabella", "superciliare"], ["browHead", "supraorbitale"], ["orbitSide", "zygofrontale"],
  ["noseRoot", "noseWall"], ["cheekbone", "malar"], ["subpupil", "orbitale"],
  ["alarSide", "cheekFront"], ["lipSide", "mouthSide"], ["chinFold", "chinSide"],
  ["jawMiddle", "jawFront"], ["jawBack", "jawSide"], ["gonion", "jawSide"],
] as const;
type Rail = typeof RAILS[number];

/**
 * Reslice one fitted skin at the same central witness. The local row
 * follows the jaw border or the line to the neighbouring facial support.
 * Station and phase widths stay fixed as the grid is refined.
 */
function band(head: IHumanHead, [site, adjacent]: Rail, local: boolean): Surface {
  const a = SITES[site];
  const b = SITES[adjacent];
  const jaw = a.place < 1.5;
  return (u, v) => {
    const turn = a.direction + (u - 0.5) * 2;
    const offset = !local ? 0 : jaw
      ? head.jaw(turn).border - head.jaw(a.direction).border
      : (turn - a.direction) * (b.place - a.place) / (b.direction - a.direction);
    return head.at(a.place + offset + 0.01 * v, turn);
  };
}

/**
 * Fit the two strips on either side of the same measured curve. Each
 * boundary derivative is per patch, independent of the output grid.
 * Reverse the two coordinates together to preserve outward winding.
 */
function strips(read: Surface, n: number, reverse: boolean, shifted: boolean): AutoMovieGeometryHermitePatch.IMesh {
  const at: Surface = reverse ? (u, v) => read(1 - u, -v) : read;
  const curve = (row: boolean, start: number, side: number): AutoMovieGeometryHermitePatch.ICurve => {
    const positions: Point[] = [];
    const tangents: Point[] = [];
    for (let i = 0; i <= n; ++i) {
      const u = row ? i / n : side;
      const v = row ? start : start + i / n;
      // Deliberately lose one column of correspondence on the centre row.
      const phase = shifted && row && v === 0 ? u + 4 * u * (1 - u) / n : u;
      positions.push(at(phase, v));
      const h = 1 / 1024;
      const across = (d: number) => row ? at(phase, v + d) : at(phase + d, v);
      tangents.push(AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(across(h), across(-h)), 0.5 / h));
    }
    return { positions, tangents };
  };
  const curves = [-1, 0, 1].map((v) => curve(true, v, 0));
  const patches = [-1, 0].map((v, j): AutoMovieGeometryHermitePatch.IPatch => {
    const west = curves.push(curve(false, v, 0), curve(false, v, 1)) - 2;
    return {
      owner: 0, south: { curve: j }, north: { curve: j + 1 },
      west: { curve: west }, east: { curve: west + 1 },
      stationRange: reverse ? [-v, -v - 1] : [v, v + 1],
      phaseRange: reverse ? [1, 0] : [0, 1],
    };
  });
  return AutoMovieGeometryHermitePatch.evaluate({ parts: ["head"], curves, patches });
}

function section(mesh: AutoMovieGeometryHermitePatch.IMesh, phase: number): Point[] {
  const points = new Map<number, Point>();
  for (let i = 0; i < mesh.positions.length / 3; ++i) {
    if (mesh.charts[2 * i + 1] !== phase) continue;
    points.set(mesh.charts[2 * i]!, [mesh.positions[3 * i]!, mesh.positions[3 * i + 1]!, mesh.positions[3 * i + 2]!]);
  }
  return [...points.entries()].sort(([a], [b]) => a - b).map(([, point]) => point);
}

/**
 * Cast a physical normal from a held-out sample. Keep every distinct
 * intersection, including one behind the original skin. This comparison
 * reads neither patch coordinates nor the correspondence of the vertices.
 */
function crossings(mesh: AutoMovieGeometryHermitePatch.IMesh, point: Point, normal: Point): number[] {
  const at = (i: number): Point => {
    const k = 3 * mesh.indices[i]!;
    return [mesh.positions[k]!, mesh.positions[k + 1]!, mesh.positions[k + 2]!];
  };
  const hits: number[] = [];
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const a = at(i);
    const b = AutoMovieGeometrySolidVector.sub(at(i + 1), a);
    const c = AutoMovieGeometrySolidVector.sub(at(i + 2), a);
    const offset = AutoMovieGeometrySolidVector.sub(point, a);
    const across = AutoMovieGeometrySolidVector.cross(normal, c);
    const area = AutoMovieGeometrySolidVector.dot(b, across);
    if (area === 0) continue;
    const u = AutoMovieGeometrySolidVector.dot(offset, across) / area;
    const along = AutoMovieGeometrySolidVector.cross(offset, b);
    const v = AutoMovieGeometrySolidVector.dot(normal, along) / area;
    // Shared triangle edges count once. The slack covers arithmetic
    // at a coincident edge and is independent of the skin budget.
    if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
    const hit = AutoMovieGeometrySolidVector.dot(c, along) / area;
    if (hits.every((d) => Math.abs(d - hit) > 1e-8)) hits.push(hit);
  }
  return hits;
}

function witnesses(surface: Surface) {
  // These stations are absent from both output grids. Both frames and
  // the reversed traversal are judged on the same physical rays.
  return [-0.31, -0.07, 0.19, 0.43].map((v) => {
    const h = 1e-4;
    const across = AutoMovieGeometrySolidVector.sub(surface(0.5 + h, v), surface(0.5 - h, v));
    const along = AutoMovieGeometrySolidVector.sub(surface(0.5, v + h), surface(0.5, v - h));
    return { point: surface(0.5, v), normal: AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(across, along))! };
  });
}

/** Extremes and turning points in profile, unit direction and curvature per millimetre. */
function profile(line: Point[]): number[] {
  const front = line.map((p) => p[2]);
  const result = [Math.min(...front), Math.max(...front)];
  for (let i = 1; i + 1 < line.length; ++i) {
    const a = AutoMovieGeometrySolidVector.sub(line[i]!, line[i - 1]!);
    const b = AutoMovieGeometrySolidVector.sub(line[i + 1]!, line[i]!);
    const length = AutoMovieGeometrySolidVector.norm(a) + AutoMovieGeometrySolidVector.norm(b);
    const turn = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.unit(b)!, AutoMovieGeometrySolidVector.unit(a)!), 2 / length);
    result.push(...line[i]!, ...AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.add(a, b))!, ...turn);
    if (a[2] * b[2] <= 0) result.push(...line[i]!);
  }
  return result;
}

test.each(["averageWoman", "averageMan"] as const)(
  "level and local rails of %s preserve the physical section under reversal and detect a shifted jaw ring",
  (name) => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const measures = humanBodyAnatomyResolve(params);
    const identity = humanHeadAnatomyResolve(params, measures);
    const joints = humanCanonicalJointsOf(params);
    const head = layHumanHead(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
    assert.equal(head.mapped, true);
    for (const rail of RAILS) for (const n of [4, 8]) {
      const fixed = band(head, rail, false);
      const rays = witnesses(fixed);
      const reference = Array.from({ length: 2 * n + 1 }, (_, i) => fixed(0.5, i / n - 1));
      const expected = profile(reference);
      for (const local of [false, true]) {
        const read = band(head, rail, local);
        let forward: number[] | undefined;
        for (const reverse of [false, true]) {
          const mesh = strips(read, n, reverse, false);
          const label = JSON.stringify({ name, rail, n, local, reverse });
          assert.equal(mesh.foldedFaces, 0, label);
          assert.ok(mesh.maxSmoothTangentGapDeg < 1e-4, label);
          for (const { point, normal } of rays) {
            const hits = crossings(mesh, point, normal);
            assert.equal(hits.length, 1, JSON.stringify({ label, point, normal, hits }));
            assert.ok(Math.abs(hits[0]!) <= 1000 * HUMAN_SKIN_ACCURACY, JSON.stringify({ label, point, hits }));
          }
          const line = section(mesh, 0.5);
          assert.equal(line.length, reference.length, label);
          assert.deepEqual(line[n], reference[n], label);
          // The ribbon and the directly sampled surface have the same
          // central support, tangents, curvature and silhouette under reversal.
          const measured = profile(line);
          assert.ok(measured.every(Number.isFinite), label);
          if (forward) {
            const other = forward;
            assert.equal(measured.length, other.length, label);
            assert.ok(measured.every((x, i) => Math.abs(x - other[i]!) < 1e-6), label);
          } else forward = measured;
          for (let i = 0; i < line.length; ++i)
            assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(line[i]!, reference[i]!)) <= 1000 * HUMAN_SKIN_ACCURACY, label);
          assert.ok(Math.abs(measured[1]! - expected[1]!) <= 1000 * HUMAN_SKIN_ACCURACY, label);
        }
        if (rail[0] === "jawMiddle" && local) {
          const shifted = section(strips(read, n, false, true), 0.5);
          assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(shifted[n]!, reference[n]!)) > 1000 * HUMAN_SKIN_ACCURACY);
        }
      }
    }
  },
);
