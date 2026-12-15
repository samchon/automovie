import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector2Tuple, IAutoMovieSolidMeshIncidence } from "@automovie/interface";

import { readGeometryRefusal } from "../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { triangulateSolidBoundary } from "./triangulateSolidBoundary";
import { triangulateSolidBoundaryEar } from "./triangulateSolidBoundaryEar";
import { triangulateSolidBoundaryIdentity } from "./triangulateSolidBoundaryIdentity";
import { triangulateSolidBoundaryPrecedes } from "./triangulateSolidBoundaryPrecedes";

const PERIOD: number = 8;

describe("triangulateSolidBoundary", () => {
  test("covers every boundary edge once with positive triangles at extreme station scales", (): void => {
    // A station-phase strip from phase 7 to phase 0 lifted one period to 8,
    // 2 scale wide, with its middle lower corner raised by `rise`.
    const boundary: IAutoMovieSolidMeshIncidence.IWalk = {
      vertices: [0, 1, 2, 3, 4],
      lifts: [0, 0, 0, 1, 1],
      winding: 0,
    };
    for (const [rise, scale] of [
      [0, 1],
      [2 ** -44, 1],
      [2 ** -44, 2 ** -1008],
      [2 ** -44, 2 ** 520],
    ] as const) {
      const chart: Map<number, AutoMovieVector2Tuple> = new Map([
        [0, [0, 7]],
        [1, [scale, 7]],
        [2, [2 * scale, 7 + rise]],
        [3, [2 * scale, 0]],
        [4, [0, 0]],
      ]);
      const triangles = requireGeometryValue(triangulateSolidBoundary(chart, boundary, PERIOD, true));
      assert.equal(triangles.length, 3);

      let twiceArea: number = 0;
      const boundaryUses: Map<string, number> = new Map();
      for (const triangle of triangles) {
        const points: AutoMovieVector2Tuple[] = triangle.vertices.map(
          (vertex: number, index: number): AutoMovieVector2Tuple => {
            const [station, phase]: AutoMovieVector2Tuple = chart.get(vertex)!;
            return [station, phase + triangle.lifts[index]! * PERIOD];
          },
        );
        const signed: number = signedDoubledTriangleArea(points[0]!, points[1]!, points[2]!);
        assert.ok(signed > 0, `triangle at rise ${rise} and station scale ${scale}`);
        twiceArea += signed;
        for (const from of [0, 1, 2] as const) {
          const to: number = (from + 1) % 3;
          const lift: number = triangle.lifts[to]! - triangle.lifts[from]!;
          const edge: string = `${triangle.vertices[from]}/${triangle.vertices[to]}/${lift}`;
          boundaryUses.set(edge, (boundaryUses.get(edge) ?? 0) + 1);
        }
      }
      // The 2 x 1 rectangle (scaled) loses one triangle of base `scale` and height `rise`.
      assert.ok(Math.abs(twiceArea / scale - (4 - rise)) < 8 * Number.EPSILON);
      for (const edge of ["0/1/0", "1/2/0", "2/3/1", "3/4/0", "4/0/-1"])
        assert.equal(boundaryUses.get(edge), 1, `covered boundary edge ${edge}`);
    }
  });

  test("refuses two cover edges that would share a global pair", (): void => {
    const chart: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [0, 0]],
      [1, [1, 0]],
      [2, [1, 1]],
    ]);
    assert.equal(
      readGeometryRefusal(
        triangulateSolidBoundary(chart, { vertices: [0, 1, 2, 0, 1, 2], lifts: [0, 0, 0, 1, 0, 1], winding: 0 }, PERIOD, true),
      ),
      "kept boundary projects distinct cover edges onto the same global pair",
    );
  });

  test("clips a concave polygon with reflex blockers and occupied edges in exact minimum-arc order", (): void => {
    // Non-convex 12-vertex star/comb polygon whose reflex tips initially block
    // neighboring ears until the reflex tips themselves are clipped.
    const chart: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [0, 0]],
      [1, [4, 0]],
      [2, [2.2, 0.8]],
      [3, [4, 2]],
      [4, [2.4, 2.5]],
      [5, [4, 4]],
      [6, [2, 3.2]],
      [7, [0, 4]],
      [8, [1.5, 2.5]],
      [9, [0, 2]],
      [10, [1.6, 1.0]],
      [11, [0, 0.5]],
    ]);
    const walk: IAutoMovieSolidMeshIncidence.IWalk = {
      vertices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      lifts: new Array<number>(12).fill(0),
      winding: 0,
    };
    const triangles: readonly {
      readonly vertices: readonly number[];
      readonly lifts: readonly number[];
    }[] = requireGeometryValue(
      triangulateSolidBoundary(chart, walk, undefined, false),
    );
    assert.equal(triangles.length, 10);
    let twiceArea: number = 0;
    for (const tri of triangles) {
      const a: AutoMovieVector2Tuple = chart.get(tri.vertices[0]!)!;
      const b: AutoMovieVector2Tuple = chart.get(tri.vertices[1]!)!;
      const c: AutoMovieVector2Tuple = chart.get(tri.vertices[2]!)!;
      const signed: number = signedDoubledTriangleArea(a, b, c);
      assert.ok(signed > 0, `positive triangle area for ${tri.vertices.join(",")}`);
      twiceArea += signed;
    }
    let polygonTwiceArea: number = 0;
    for (let k: number = 0; k < walk.vertices.length; ++k) {
      const p: AutoMovieVector2Tuple = chart.get(walk.vertices[k]!)!;
      const q: AutoMovieVector2Tuple = chart.get(
        walk.vertices[(k + 1) % walk.vertices.length]!,
      )!;
      polygonTwiceArea += p[0] * q[1] - q[0] * p[1];
    }
    assert.ok(Math.abs(twiceArea - polygonTwiceArea) < 1e-10);
  });

  test("matches brute-force minimum-arc ear clipping identically and performs exactly N vertex map reads", (): void => {
    const n: number = 24;
    const backing: Map<number, AutoMovieVector2Tuple> = new Map();
    const walkVertices: number[] = [];
    const walkLifts: number[] = [];
    // Construct a 24-vertex sawtooth concave ring with alternating inner/outer radii.
    for (let k: number = 0; k < n; ++k) {
      const angle: number = (2 * Math.PI * k) / n;
      const r: number = k % 2 === 0 ? 4.0 : 2.3 + 0.25 * Math.sin(3 * angle);
      backing.set(k, [r * Math.cos(angle), r * Math.sin(angle)]);
      walkVertices.push(k);
      walkLifts.push(0);
    }
    let gets: number = 0;
    const counting: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>> = {
      get size(): number {
        return backing.size;
      },
      get(key: number): Readonly<AutoMovieVector2Tuple> | undefined {
        gets += 1;
        return backing.get(key);
      },
      has(key: number): boolean {
        return backing.has(key);
      },
      forEach(
        callbackfn: (
          value: Readonly<AutoMovieVector2Tuple>,
          key: number,
          map: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
        ) => void,
      ): void {
        backing.forEach(
          (value: AutoMovieVector2Tuple, key: number): void =>
            callbackfn(value, key, counting),
        );
      },
      entries(): MapIterator<[number, Readonly<AutoMovieVector2Tuple>]> {
        return backing.entries();
      },
      keys(): MapIterator<number> {
        return backing.keys();
      },
      values(): MapIterator<Readonly<AutoMovieVector2Tuple>> {
        return backing.values();
      },
      [Symbol.iterator](): MapIterator<
        [number, Readonly<AutoMovieVector2Tuple>]
      > {
        return backing[Symbol.iterator]();
      },
    };
    const walk: IAutoMovieSolidMeshIncidence.IWalk = {
      vertices: walkVertices,
      lifts: walkLifts,
      winding: 0,
    };
    const occupied: Set<string> = new Set(["0/2", "4/6"]);
    const fastTriangles: readonly {
      readonly vertices: readonly number[];
      readonly lifts: readonly number[];
    }[] = requireGeometryValue(
      triangulateSolidBoundary(counting, walk, undefined, false, occupied),
    );
    assert.equal(gets, n);

    // Brute-force reference using triangulateSolidBoundaryEar in original order.
    const corners: ITriangulateSolidBoundaryCorner[] = walkVertices.map(
      (id: number): ITriangulateSolidBoundaryCorner => {
        const pt: AutoMovieVector2Tuple = backing.get(id)!;
        return { id, lift: 0, point: pt, original: pt };
      },
    );
    const working: number[] = corners.map(
      (_c: ITriangulateSolidBoundaryCorner, idx: number): number => idx,
    );
    const links: Map<string, number> = new Map();
    for (let k: number = 0; k < n; ++k) {
      const [key, turn]: [string, number] = triangulateSolidBoundaryIdentity(
        corners[k]!,
        corners[(k + 1) % n]!,
      );
      links.set(key, turn);
    }
    const refTriangles: { vertices: [number, number, number]; lifts: [number, number, number] }[] = [];
    while (working.length >= 3) {
      let at: number = -1;
      let bestArc: number = Infinity;
      let bestId: number = Infinity;
      let bestLift: number = Infinity;
      for (let idx: number = 0; idx < working.length; ++idx) {
        const b: ITriangulateSolidBoundaryCorner = corners[working[idx]!]!;
        const gap: number = Math.abs(
          working[(idx + working.length - 1) % working.length]! -
            working[(idx + 1) % working.length]!,
        );
        const arc: number = Math.min(gap, n - gap);
        if (
          (at >= 0 &&
            !triangulateSolidBoundaryPrecedes(arc, b, bestArc, bestId, bestLift)) ||
          !triangulateSolidBoundaryEar(
            corners,
            working,
            idx,
            undefined,
            links,
            false,
            Infinity,
            occupied,
          )
        )
          continue;
        at = idx;
        bestArc = arc;
        bestId = b.id;
        bestLift = b.lift;
      }
      assert.ok(at >= 0);
      const a: ITriangulateSolidBoundaryCorner =
        corners[working[(at + working.length - 1) % working.length]!]!;
      const b: ITriangulateSolidBoundaryCorner = corners[working[at]!]!;
      const c: ITriangulateSolidBoundaryCorner =
        corners[working[(at + 1) % working.length]!]!;
      refTriangles.push({ vertices: [a.id, b.id, c.id], lifts: [0, 0, 0] });
      for (const edge of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const [key, turn]: [string, number] = triangulateSolidBoundaryIdentity(
          edge[0]!,
          edge[1]!,
        );
        links.set(key, turn);
      }
      working.splice(at, 1);
    }
    assert.deepEqual(fastTriangles, refTriangles);
  });
});

/** Twice the signed area of a station-phase triangle; positive when counterclockwise. */
function signedDoubledTriangleArea(
  a: AutoMovieVector2Tuple,
  b: AutoMovieVector2Tuple,
  c: AutoMovieVector2Tuple,
): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
