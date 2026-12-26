import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import type { IModelForm } from "./IModelForm";
import { exposedFaces } from "./exposedFaces";
import { mergeConvexPolygons } from "./mergeConvexPolygons";
import { prismCell } from "./prismCell";

function polygonArea3D(loop: readonly IAutoMovieVector3[]): number {
  const a: IAutoMovieVector3 = loop[0]!;
  let area: number = 0;
  for (let i: number = 2; i < loop.length; ++i) {
    const b: IAutoMovieVector3 = loop[i - 1]!;
    const c: IAutoMovieVector3 = loop[i]!;
    const ux: number = b.x - a.x;
    const uy: number = b.y - a.y;
    const uz: number = b.z - a.z;
    const vx: number = c.x - a.x;
    const vy: number = c.y - a.y;
    const vz: number = c.z - a.z;
    const cx: number = uy * vz - uz * vy;
    const cy: number = uz * vx - ux * vz;
    const cz: number = ux * vy - uy * vx;
    area += 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
  }
  return area;
}

function pointInsideCell(cell: IModelForm, p: IAutoMovieVector3): boolean {
  return cell.cell!.hull.faces.every(
    ({ normal, offset }) =>
      normal.x * p.x + normal.y * p.y + normal.z * p.z - offset < -1e-6,
  );
}

function pointOutsideCell(cell: IModelForm, p: IAutoMovieVector3): boolean {
  return cell.cell!.hull.faces.some(
    ({ normal, offset }) =>
      normal.x * p.x + normal.y * p.y + normal.z * p.z - offset > 1e-6,
  );
}

function key2D(p: IAutoMovieVector2): string {
  return `${p.x},${p.y}`;
}

/** Verify no vertex lies strictly inside any interior edge segment and every interior edge cancels. */
function assertConformingCells(
  cells: readonly IModelForm[],
  outerBoundary: readonly IAutoMovieVector2[],
): void {
  const boundaryEdges = new Set<string>();
  for (let i: number = 0; i < outerBoundary.length; ++i) {
    const a: IAutoMovieVector2 = outerBoundary[i]!;
    const b: IAutoMovieVector2 = outerBoundary[(i + 1) % outerBoundary.length]!;
    boundaryEdges.add(`${key2D(a)}->${key2D(b)}`);
  }
  const allVertices: IAutoMovieVector2[] = [];
  const interiorCounts = new Map<string, number>();
  const interiorSegments: [IAutoMovieVector2, IAutoMovieVector2][] = [];
  for (const cell of cells) {
    const front = cell.cell!.hull.faces.find((face) => face.normal.z > 0.5)!;
    const loop: IAutoMovieVector2[] = front.loop.map(({ x, y }) => ({ x, y }));
    for (let i: number = 0; i < loop.length; ++i) {
      const a: IAutoMovieVector2 = loop[i]!;
      const b: IAutoMovieVector2 = loop[(i + 1) % loop.length]!;
      allVertices.push(a);
      const fwd: string = `${key2D(a)}->${key2D(b)}`;
      if (boundaryEdges.has(fwd)) continue;
      interiorCounts.set(fwd, (interiorCounts.get(fwd) ?? 0) + 1);
      interiorSegments.push([a, b]);
    }
  }
  // Every directed interior edge must appear once and have an exact opposite match.
  for (const [edge, count] of interiorCounts) {
    assert.equal(count, 1, `duplicate interior edge ${edge}`);
    const [from, to] = edge.split("->");
    assert.equal(
      interiorCounts.get(`${to}->${from}`),
      1,
      `unmatched interior edge ${edge}`,
    );
  }
  // No vertex may lie strictly inside any retained interior edge (no T-junctions).
  for (const [a, b] of interiorSegments) {
    const dx: number = b.x - a.x;
    const dy: number = b.y - a.y;
    const lenSq: number = dx * dx + dy * dy;
    for (const v of allVertices) {
      if (
        (v.x === a.x && v.y === a.y) ||
        (v.x === b.x && v.y === b.y)
      )
        continue;
      const cross: number = (v.x - a.x) * dy - (v.y - a.y) * dx;
      const dot: number = (v.x - a.x) * dx + (v.y - a.y) * dy;
      const strictlyOnSegment: boolean =
        Math.abs(cross) < 1e-12 && dot > 1e-12 && dot < lenSq - 1e-12;
      assert.equal(strictlyOnSegment, false, `T-junction vertex (${v.x},${v.y})`);
    }
  }
}

describe("mergeConvexPolygons T-junction preservation", () => {
  test("preserves conforming L-shape cells across triangle permutations and vertex cycles", () => {
    // Vertices 1=(0.2,0), 3=(0.1,0.1), 5=(0,0.2) are collinear; merging [0,1,3]
    // and [0,3,5] across diagonal (0,3) would strip vertex 3 in prismCell and
    // create a T-junction against [1,2,3] and [3,4,5].
    const board: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 0.2, y: 0 },
      { x: 0.2, y: 0.1 },
      { x: 0.1, y: 0.1 },
      { x: 0.1, y: 0.2 },
      { x: 0, y: 0.2 },
    ];
    const baseTris: readonly (readonly [number, number, number])[] = [
      [0, 1, 3],
      [0, 3, 5],
      [1, 2, 3],
      [3, 4, 5],
    ];
    const orderings: readonly (readonly number[])[] = [
      [0, 1, 2, 3],
      [3, 2, 1, 0],
      [1, 3, 0, 2],
      [2, 0, 3, 1],
    ];
    for (const order of orderings) {
      for (let shift: number = 0; shift < 3; ++shift) {
        const triangles: number[] = [];
        for (const idx of order) {
          const tri = baseTris[idx]!;
          triangles.push(
            tri[shift % 3]!,
            tri[(shift + 1) % 3]!,
            tri[(shift + 2) % 3]!,
          );
        }
        const merged: IAutoMovieVector2[][] = mergeConvexPolygons(
          board,
          triangles,
        );
        assert.equal(merged.length, 2);
        const cells: IModelForm[] = merged.map((poly) => {
          const cell: IModelForm | null = prismCell(poly, 0.5);
          assert.ok(cell !== null);
          return cell;
        });
        assertConformingCells(cells, board);
        const warnings: string[] = [];
        const exposed = exposedFaces(cells, undefined, (reason) => {
          warnings.push(reason);
        });
        assert.deepEqual(warnings, []);
        let totalExposedArea: number = 0;
        for (const face of exposed) totalExposedArea += polygonArea3D(face.loop);
        assert.ok(
          Math.abs(totalExposedArea - (0.8 * 0.5 + 2 * 0.03)) < 1e-14,
          `exposed area ${totalExposedArea}`,
        );
        const totalVolume: number = cells.reduce(
          (sum, cell) => sum + cell.volume,
          0,
        );
        assert.ok(
          Math.abs(totalVolume - 0.015) < 1e-14,
          `volume ${totalVolume}`,
        );
        // Reflex notch (0.15, 0.15, 0) stays strictly outside every cell;
        // interior L-arms remain solid.
        assert.ok(
          cells.every((cell) =>
            pointOutsideCell(cell, { x: 0.15, y: 0.15, z: 0 }),
          ),
        );
        // Sample points strictly inside each L-arm and off all possible interior
        // cut lines (y = x, x = 0.1, y = 0.1).
        for (const inside of [
          { x: 0.07, y: 0.03, z: 0 },
          { x: 0.03, y: 0.07, z: 0 },
          { x: 0.15, y: 0.05, z: 0 },
          { x: 0.05, y: 0.15, z: 0 },
        ]) {
          assert.ok(cells.some((cell) => pointInsideCell(cell, inside)));
        }
      }
    }
  });

  test("merges collinear exterior-only corners into a clean 2x1 rectangle after prismCell cleanup", () => {
    const points: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    const triangles: readonly number[] = [
      0, 1, 4,
      0, 4, 5,
      1, 2, 3,
      1, 3, 4,
    ];
    const merged: IAutoMovieVector2[][] = mergeConvexPolygons(points, triangles);
    assert.equal(merged.length, 1);
    const cell: IModelForm | null = prismCell(merged[0]!, 1);
    assert.ok(cell !== null);
    assert.equal(cell.cell!.points.length, 8);
    assert.equal(cell.cell!.hull.faces.length, 6);
    assert.equal(cell.cell!.hull.edges?.length, 12);
    assert.ok(Math.abs(cell.volume - 2) < 1e-14);
    const front = cell.cell!.hull.faces.find((face) => face.normal.z > 0.5)!;
    assert.equal(front.loop.length, 4);
    assert.ok(Math.abs(polygonArea3D(front.loop) - 2) < 1e-14);
    const corners: string[] = front.loop
      .map(({ x, y }) => `${x},${y}`)
      .sort();
    assert.deepEqual(corners, ["0,0", "0,1", "2,0", "2,1"]);
  });

  test("merges a large convex fan into one polygon in O(N) without quadratic scans or loop copies", () => {
    const runFan = (sides: number): number => {
      let reads: number = 0;
      const raw: IAutoMovieVector2[] = Array.from({ length: sides }, (_, k) => {
        const angle: number = (2 * Math.PI * k) / sides;
        return { x: cosBinary64(angle), y: sinBinary64(angle) };
      });
      const watched: IAutoMovieVector2[] = raw.map((p) => ({
        get x(): number {
          ++reads;
          return p.x;
        },
        get y(): number {
          ++reads;
          return p.y;
        },
      }));
      const triangles: number[] = [];
      for (let i: number = 1; i + 1 < sides; ++i) triangles.push(0, i, i + 1);
      const merged: IAutoMovieVector2[][] = mergeConvexPolygons(watched, triangles);
      assert.equal(merged.length, 1);
      assert.equal(merged[0]!.length, sides);
      const area: number = measurePlanarArea(merged[0]!);
      const expectedArea: number = 0.5 * sides * sinBinary64((2 * Math.PI) / sides);
      assert.ok(Math.abs(area - expectedArea) < 1e-12);
      return reads;
    };
    const reads64: number = runFan(64);
    const reads128: number = runFan(128);
    assert.ok(reads128 <= 2.3 * reads64, `expected linear fan reads: ${reads64} -> ${reads128}`);
  });
});
