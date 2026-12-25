import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fitGrowth } from "../test/engine/fitGrowth";
import { solidMeshPlanTriangulate } from "./solidMeshPlanTriangulate";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";

const readGeometryFailureReason = AutoMovieGeometryResultOperations.readGeometryFailureReason;

const period: number = 2 * Math.PI;
const n: number = 8;
const inside = (u: number): boolean => u > 0 && u < 1;

/* Two periodic cycles of n points at u = 0 and u = 1, the first rotated by `offset` steps. */
function annulus(offset: number): {
  points: Map<number, readonly [number, number]>;
  constraints: IAutoMovieSolidMeshConstraints.ISegment[];
} {
  const points: Map<number, readonly [number, number]> = new Map();
  for (let k: number = 0; k < n; ++k) points.set(k, [0, (period * ((k + offset) % n)) / n]);
  for (let k: number = 0; k < n; ++k) points.set(n + k, [1, (period * k) / n]);
  const constraints: IAutoMovieSolidMeshConstraints.ISegment[] = [];
  for (const base of [0, n])
    for (let k: number = 0; k < n; ++k) {
      const a: number = base + k;
      const b: number = base + ((k + 1) % n);
      constraints.push({ a, b, turn: Math.round((points.get(a)![1] - points.get(b)![1]) / period) });
    }
  return { points, constraints };
}

/* Reads of a counting vertex map: point lookups and whole-map passes. */
interface IReads {
  gets: number;
  passes: number;
}

/* A read-only view of `backing` that counts its reads into `reads`. */
function counting(
  backing: Map<number, readonly [number, number]>,
  reads: IReads,
): ReadonlyMap<number, readonly [number, number]> {
  const view: ReadonlyMap<number, readonly [number, number]> = {
    get size(): number {
      return backing.size;
    },
    get(key: number): readonly [number, number] | undefined {
      reads.gets += 1;
      return backing.get(key);
    },
    has(key: number): boolean {
      return backing.has(key);
    },
    forEach(
      callbackfn: (
        value: readonly [number, number],
        key: number,
        map: ReadonlyMap<number, readonly [number, number]>,
      ) => void,
    ): void {
      reads.passes += 1;
      backing.forEach((value: readonly [number, number], key: number): void => callbackfn(value, key, view));
    },
    entries(): MapIterator<[number, readonly [number, number]]> {
      reads.passes += 1;
      return backing.entries();
    },
    keys(): MapIterator<number> {
      reads.passes += 1;
      return backing.keys();
    },
    values(): MapIterator<readonly [number, number]> {
      reads.passes += 1;
      return backing.values();
    },
    [Symbol.iterator](): MapIterator<[number, readonly [number, number]]> {
      reads.passes += 1;
      return backing[Symbol.iterator]();
    },
  };
  return view;
}

/* An outer rectangle [0, 4 * holeCount + 2] x [0, 4] around `holeCount` clockwise unit square holes. */
function strip(holeCount: number): {
  points: Map<number, readonly [number, number]>;
  constraints: IAutoMovieSolidMeshConstraints.ISegment[];
  keeps: (u: number, v: number) => boolean;
} {
  const points: Map<number, readonly [number, number]> = new Map();
  const constraints: IAutoMovieSolidMeshConstraints.ISegment[] = [];
  const outerRight: number = 4 * holeCount + 2;
  points.set(0, [0, 0]);
  points.set(1, [outerRight, 0]);
  points.set(2, [outerRight, 4]);
  points.set(3, [0, 4]);
  constraints.push(
    { a: 0, b: 1, turn: 0 },
    { a: 1, b: 2, turn: 0 },
    { a: 2, b: 3, turn: 0 },
    { a: 3, b: 0, turn: 0 },
  );
  let nextId: number = 4;
  for (let h: number = 0; h < holeCount; ++h) {
    const u0: number = 2 + 4 * h;
    const u1: number = u0 + 1;
    const a: number = nextId;
    const b: number = nextId + 1;
    const c: number = nextId + 2;
    const d: number = nextId + 3;
    nextId += 4;
    points.set(a, [u0, 1.5]);
    points.set(b, [u0, 2.5]);
    points.set(c, [u1, 2.5]);
    points.set(d, [u1, 1.5]);
    constraints.push(
      { a, b, turn: 0 },
      { a: b, b: c, turn: 0 },
      { a: c, b: d, turn: 0 },
      { a: d, b: a, turn: 0 },
    );
  }
  const keeps = (u: number, v: number): boolean => {
    if (u <= 0 || u >= outerRight || v <= 0 || v >= 4) return false;
    if (v > 1.5 && v < 2.5) {
      for (let h: number = 0; h < holeCount; ++h) {
        const u0: number = 2 + 4 * h;
        if (u > u0 && u < u0 + 1) return false;
      }
    }
    return true;
  };
  return { points, constraints, keeps };
}

/* Plan a strip of `holeCount` holes through a counting vertex map. */
function plannedReads(holeCount: number): IReads {
  const reads: IReads = { gets: 0, passes: 0 };
  const { points, constraints, keeps } = strip(holeCount);
  const planned: IAutoMovieSolidMeshPlan.IResult = solidMeshPlanTriangulate(counting(points, reads), constraints, keeps);
  assert(planned.success, planned.success ? undefined : readGeometryFailureReason(planned));
  // Euler: V vertices around H holes hold V + 2 H - 2 triangles, here 6 H + 2, over the plate less its holes.
  assert.equal(planned.value.triangles.length, 6 * holeCount + 2);
  let total: number = 0;
  for (const { vertices } of planned.value.triangles) {
    const [a, b, c] = vertices.map((id: number): readonly [number, number] => points.get(id)!);
    const area: number = ((b![0] - a![0]) * (c![1] - a![1]) - (b![1] - a![1]) * (c![0] - a![0])) / 2;
    assert.ok(area > 0, `area ${vertices.join("/")}`);
    total += area;
  }
  assert.ok(nclose(total, 4 * (4 * holeCount + 2) - holeCount, 1e-12 * total), "the triangles tile the plate");
  return reads;
}

describe("solidMeshPlanTriangulate", () => {
  test("bridges two periodic cycles into 2n positive triangles that tile the annulus", () => {
    for (const offset of [4, 3, 0])
      for (const scale of [1, 40]) {
        const label: string = `offset ${offset} scale ${scale}`;
        const { points, constraints } = annulus(offset);
        const result: IAutoMovieSolidMeshPlan.IResult = solidMeshPlanTriangulate(
          points,
          constraints,
          inside,
          period,
          true,
          undefined,
          scale,
        );
        assert(result.success, result.success ? label : `${label}: ${readGeometryFailureReason(result)}`);
        // A strip between two n-gons has n + n triangles; the lifted charts tile the 1 x 2 pi annulus.
        assert.equal(result.value.triangles.length, 2 * n, `${label} triangles`);
        let total: number = 0;
        for (const triangle of result.value.triangles) {
          const [a, b, c] = triangle.vertices.map((id: number, k: number): [number, number] => [
            points.get(id)![0],
            points.get(id)![1] + triangle.lifts[k]! * period,
          ]) as [[number, number], [number, number], [number, number]];
          const area: number = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
          const span: number = Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1]);
          assert(area > 0, `${label} area ${triangle.vertices.join("/")}`);
          assert(span < period / 2, `${label} span ${triangle.vertices.join("/")}`);
          total += area;
        }
        assert(nclose(total, period, 1e-12 * period), `${label} total`);
      }
  });

  test("refuses when every bridge edge is occupied", () => {
    const { points, constraints } = annulus(0);
    const occupied: Set<string> = new Set();
    for (let a: number = 0; a < n; ++a) for (let b: number = n; b < 2 * n; ++b) occupied.add(`${a}/${b}`);
    const blocked: IAutoMovieSolidMeshPlan.IResult = solidMeshPlanTriangulate(points, constraints, inside, period, true, occupied);
    assert.ok(!blocked.success);
    assert.deepEqual(blocked.errors.map(({ type, reason }) => [type, reason]), [
      ["construction", "visibility left a kept boundary without an admitted component bridge"],
    ]);
  });

  test("refuses a constraint with a missing endpoint", () => {
    const constraint: IAutoMovieSolidMeshConstraints.ISegment = { a: 0, b: 1, turn: 0 };
    const invalid: IAutoMovieSolidMeshPlan.IResult = solidMeshPlanTriangulate(
      new Map<number, readonly [number, number]>([[0, [0, 0]]]),
      [constraint],
      (): boolean => true,
    );
    assert.ok(!invalid.success);
    const fault: IAutoMovieSolidMeshPlan.IError = invalid.errors[0]!;
    assert.equal(fault.type, "construction");
    assert.equal(fault.path, "$input.constraints[0]");
    assert.deepEqual(fault.value, constraint);
    assert.equal(fault.reason, "constraint 0 has an unavailable endpoint or invalid turn");
  });

  test("bridges holes with indexed lookups and a fixed number of whole vertex map passes", (): void => {
    const runs: [number, IReads][] = [6, 12, 24].map((holes: number): [number, IReads] => [holes, plannedReads(holes)]);
    // Each of the H bridges may look at every vertex once, and there are 4 H + 4 of them.
    const growth: number = fitGrowth(runs.map(([holes, { gets }]): [number, number] => [holes, gets]));
    assert.ok(growth <= 2, `lookups grow as the power ${growth} of the holes`);
    // A bridge adds one edge and joins two walks, so no bridge rereads the whole map.
    for (const [holes, { passes }] of runs)
      assert.equal(passes, runs[0]![1].passes, `whole vertex map passes for ${holes} holes`);
  });
});
