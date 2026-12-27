import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { orient2d } from "../binary64/orient2d";
import { weldDistance } from "../mesh-topology/weldDistance";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";
import { exposedFaces } from "./exposedFaces";
import { extrudedForms } from "./extrudedForms";
import { mergeConvexPolygons } from "./mergeConvexPolygons";
import { prismCell } from "./prismCell";

function polygonArea(loop: readonly IAutoMovieVector2[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < loop.length; ++i) {
    const a: IAutoMovieVector2 = loop[i]!;
    const b: IAutoMovieVector2 = loop[(i + 1) % loop.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return 0.5 * sum;
}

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

describe("prismCell and mergeConvexPolygons", () => {
  test("prismCell matches convexCell on convex polygons and strips collinear vertices", () => {
    const loop: readonly IAutoMovieVector2[] = [
      { x: 1, y: 2 },
      { x: 2.5, y: 2 },
      { x: 4, y: 2 },
      { x: 5, y: 3.5 },
      { x: 3.2, y: 6 },
      { x: 0.8, y: 4.2 },
    ];
    const depth: number = 0.75;
    const prism = prismCell(loop, depth);
    const vertices: IAutoMovieVector3[] = [];
    for (const z of [-depth / 2, depth / 2])
      for (const { x, y } of loop) vertices.push({ x, y, z });
    const ref = convexCell(vertices);
    assert.ok(prism !== null && ref !== null);
    assert.equal(prism.cell!.hull.faces.length, ref.cell!.hull.faces.length);
    assert.equal(prism.cell!.points.length, ref.cell!.points.length);
    assert.ok(Math.abs(prism.volume - ref.volume) < 1e-12);
    assert.ok(Math.abs(prism.centroid.x - ref.centroid.x) < 1e-12);
    assert.ok(Math.abs(prism.centroid.y - ref.centroid.y) < 1e-12);
    assert.ok(Math.abs(prism.centroid.z - ref.centroid.z) < 1e-12);
    assert.ok(Math.abs(prism.unit.x - ref.unit.x) < 1e-12);
    assert.ok(Math.abs(prism.unit.y - ref.unit.y) < 1e-12);
    assert.ok(Math.abs(prism.unit.z - ref.unit.z) < 1e-12);
    // Collinear midpoint (2.5, 2) was stripped, leaving 5 sides + 2 caps = 7 faces.
    assert.equal(prism.cell!.hull.faces.length, 7);
    assert.equal(prism.cell!.hull.edges?.length, 15);
  });

  test("mergeConvexPolygons preserves topology (chi=0), probes, and boundary incidence on a through-hole frame", () => {
    const outer: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 4 },
      { x: 0, y: 4 },
    ];
    const hole: readonly IAutoMovieVector2[] = [
      { x: 2, y: 1 },
      { x: 4, y: 1 },
      { x: 4, y: 3 },
      { x: 2, y: 3 },
    ];
    const region = triangulateRegion(outer, [hole], "frame");
    assert.ok(region.success);
    const triCount: number = region.value.triangles.length / 3;
    const merged: IAutoMovieVector2[][] = mergeConvexPolygons(
      region.value.points,
      region.value.triangles,
    );
    assert.ok(merged.length < triCount, `${merged.length} < ${triCount}`);

    let totalArea: number = 0;
    const cells: IModelForm[] = [];
    for (const poly of merged) {
      assert.ok(poly.length >= 3);
      for (let i: number = 0; i < poly.length; ++i) {
        const a: IAutoMovieVector2 = poly[i]!;
        const b: IAutoMovieVector2 = poly[(i + 1) % poly.length]!;
        const c: IAutoMovieVector2 = poly[(i + 2) % poly.length]!;
        assert.ok(orient2d(a.x, a.y, b.x, b.y, c.x, c.y) >= 0);
      }
      totalArea += polygonArea(poly);
      const cell: IModelForm | null = prismCell(poly, 1);
      assert.ok(cell !== null);
      cells.push(cell);
    }
    assert.ok(Math.abs(totalArea - 20) < 1e-12, `${totalArea}`);

    const warnings: string[] = [];
    const exposed = exposedFaces(cells, undefined, (reason) => {
      warnings.push(reason);
    });
    assert.deepEqual(warnings, []);

    // Outer perimeter 20 + hole perimeter 8 (depth 1) + 2 caps of area 20 = 68.
    let exposedArea: number = 0;
    const vertices = new Set<string>();
    const undirectedEdges = new Set<string>();
    const directedEdges = new Map<string, number>();
    for (const face of exposed) {
      exposedArea += polygonArea3D(face.loop);
      const n: number = face.loop.length;
      for (let i: number = 0; i < n; ++i) {
        const a: IAutoMovieVector3 = face.loop[i]!;
        const b: IAutoMovieVector3 = face.loop[(i + 1) % n]!;
        const ka: string = `${a.x},${a.y},${a.z}`;
        const kb: string = `${b.x},${b.y},${b.z}`;
        vertices.add(ka);
        const dir: string = `${ka}->${kb}`;
        directedEdges.set(dir, (directedEdges.get(dir) ?? 0) + 1);
        undirectedEdges.add(ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`);
      }
    }
    assert.ok(Math.abs(exposedArea - 68) < 1e-12, `exposed area ${exposedArea}`);
    // Closed orientable genus-1 surface (one through-hole): every edge has
    // exact opposite pair and Euler characteristic V - E + F = 0.
    for (const [dir, count] of directedEdges) {
      assert.equal(count, 1, `duplicate boundary half-edge ${dir}`);
      const [ka, kb] = dir.split("->");
      assert.equal(directedEdges.get(`${kb}->${ka}`), 1, `open boundary edge ${dir}`);
    }
    assert.equal(
      vertices.size - undirectedEdges.size + exposed.length,
      0,
      `Euler chi=${vertices.size}-${undirectedEdges.size}+${exposed.length}`,
    );

    // Hole probe is empty; solid frame probes are occupied.
    assert.ok(cells.every((cell) => pointOutsideCell(cell, { x: 3, y: 2, z: 0 })));
    for (const p of [
      { x: 1, y: 2, z: 0 },
      { x: 5, y: 2, z: 0 },
      { x: 3, y: 0.5, z: 0 },
      { x: 3, y: 3.5, z: 0 },
    ]) {
      assert.ok(cells.some((cell) => pointInsideCell(cell, p)));
    }
  });

  test("mergeConvexPolygons refuses a subtly reflex corner where uncertified cross rounds to zero", () => {
    const e: number = Number.EPSILON;
    // prev=(0,0), curr=(1,1+e), next=(2+2e,2+4e) has exact orient2d = -2e^2 < 0.
    const points: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 1 + e },
      { x: 2 + 2 * e, y: 2 + 4 * e },
      { x: 0, y: 4 },
    ];
    const triangles: readonly number[] = [0, 1, 3, 1, 2, 3];
    const merged: IAutoMovieVector2[][] = mergeConvexPolygons(points, triangles);
    assert.equal(merged.length, 2);
  });

  test("prismCell handles duplicates, collinear collapse, weld depth threshold, reversed loops, and invalid inputs", () => {
    const square: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    // Consecutive duplicates and closing duplicate match the clean square.
    const dup = prismCell(
      [square[0]!, square[0]!, square[1]!, square[2]!, square[2]!, square[3]!, square[0]!],
      2,
    );
    assert.ok(dup !== null);
    assert.equal(dup.cell!.hull.faces.length, 6);
    assert.equal(dup.cell!.points.length, 8);
    assert.ok(Math.abs(dup.volume - 2) < 1e-14);

    // Collinear-only loop collapses to null.
    assert.equal(
      prismCell([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }], 1),
      null,
    );

    // Depth either side of weldDistance(reach) for reach = 1 (tol = 1e-12).
    const tol: number = weldDistance(1);
    assert.equal(prismCell(square, 0.5 * tol), null);
    const thin = prismCell(square, 10 * tol);
    assert.ok(thin !== null);
    assert.ok(Math.abs(thin.volume - 10 * tol) < 1e-24);

    // Reversed (clockwise) convex loop falls back cleanly to convexCell.
    const reversed = prismCell([...square].reverse(), 2);
    assert.ok(reversed !== null);
    assert.ok(Math.abs(reversed.volume - 2) < 1e-12);
    assert.ok(Math.abs(reversed.centroid.x - 0.5) < 1e-12);
    assert.ok(Math.abs(reversed.centroid.y - 0.5) < 1e-12);

    // Nullable invalid inputs.
    assert.equal(prismCell(square.slice(0, 2), 1), null);
    assert.equal(prismCell(square, 0), null);
    assert.equal(prismCell(square, -1), null);
    assert.equal(prismCell(square, Number.MIN_VALUE), null);
    assert.equal(prismCell(square, Number.POSITIVE_INFINITY), null);
  });

  test("prismCell computes exact volume, centroid, principal moments and axes on translated nonsquare prisms", () => {
    // W=6 along X, H=2 along Y, D=4 along Z, translated to (10, -5).
    // Distinct moments: Ixx = (2^2+4^2)/12 = 20/12, Izz = (6^2+2^2)/12 = 40/12, Iyy = (6^2+4^2)/12 = 52/12.
    const rect: readonly IAutoMovieVector2[] = [
      { x: 10, y: -5 },
      { x: 16, y: -5 },
      { x: 16, y: -3 },
      { x: 10, y: -3 },
    ];
    const cell = prismCell(rect, 4);
    assert.ok(cell !== null);
    assert.ok(Math.abs(cell.volume - 48) < 1e-12);
    assert.ok(Math.abs(cell.centroid.x - 13) < 1e-12);
    assert.ok(Math.abs(cell.centroid.y - -4) < 1e-12);
    assert.ok(Math.abs(cell.centroid.z) < 1e-12);
    assert.ok(Math.abs(cell.unit.x - 20 / 12) < 1e-12);
    assert.ok(Math.abs(cell.unit.y - 40 / 12) < 1e-12);
    assert.ok(Math.abs(cell.unit.z - 52 / 12) < 1e-12);

    // Principal basis columns rotated to world frame must map unit.(x,y,z) to world (X,Z,Y).
    const e0: IAutoMovieVector3 = rotateVector(cell.inertiaRotation, { x: 1, y: 0, z: 0 });
    const e1: IAutoMovieVector3 = rotateVector(cell.inertiaRotation, { x: 0, y: 1, z: 0 });
    const e2: IAutoMovieVector3 = rotateVector(cell.inertiaRotation, { x: 0, y: 0, z: 1 });
    assert.ok(Math.abs(Math.abs(e0.x) - 1) < 1e-12);
    assert.ok(Math.abs(Math.abs(e1.z) - 1) < 1e-12);
    assert.ok(Math.abs(Math.abs(e2.y) - 1) < 1e-12);
  });

  test("prismCell and extrudedForms keep valid large nonsquare prisms without fourth-order overflow", () => {
    const w: number = 3e80;
    const h: number = 1e80;
    const depth: number = 2e80;
    const outer: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ];
    const cell = prismCell(outer, depth);
    assert.ok(cell !== null);
    const expectedVol: number = 6e240;
    assert.ok(Number.isFinite(cell.volume) && cell.volume > 0);
    assert.ok(Math.abs(cell.volume - expectedVol) / expectedVol < 1e-12);
    // Ascending distinct moments: (1+4)/12, (9+1)/12, (9+4)/12 times 1e160.
    const ix: number = (h * h + depth * depth) / 12;
    const iz: number = (w * w + h * h) / 12;
    const iy: number = (w * w + depth * depth) / 12;
    assert.ok(Math.abs(cell.unit.x - ix) / ix < 1e-12);
    assert.ok(Math.abs(cell.unit.y - iz) / iz < 1e-12);
    assert.ok(Math.abs(cell.unit.z - iy) / iy < 1e-12);

    const forms = extrudedForms({ type: "extrusion", outer, depth });
    assert.equal(forms.length, 1);
    assert.ok(Math.abs(forms[0]!.volume - expectedVol) / expectedVol < 1e-12);
  });

  test("prismCell strips long subdivided collinear sides in O(N) while preserving exact volume and chi = 2", () => {
    const runSubdivided = (stepsPerEdge: number): number => {
      let reads: number = 0;
      const raw: IAutoMovieVector2[] = [];
      for (let i: number = 0; i < stepsPerEdge; ++i)
        raw.push({ x: (2 * i) / stepsPerEdge, y: 0 });
      for (let i: number = 0; i < stepsPerEdge; ++i)
        raw.push({ x: 2, y: i / stepsPerEdge });
      for (let i: number = 0; i < stepsPerEdge; ++i)
        raw.push({ x: 2 - (2 * i) / stepsPerEdge, y: 1 });
      for (let i: number = 0; i < stepsPerEdge; ++i)
        raw.push({ x: 0, y: 1 - i / stepsPerEdge });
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
      const cell = prismCell(watched, 3);
      assert.ok(cell !== null);
      assert.equal(cell.cell!.hull.vertices.length, 8);
      assert.equal(cell.cell!.hull.faces.length, 6);
      assert.equal(cell.cell!.hull.edges!.length, 12);
      assert.equal(
        cell.cell!.hull.vertices.length -
          cell.cell!.hull.edges!.length +
          cell.cell!.hull.faces.length,
        2,
      );
      assert.ok(Math.abs(cell.volume - 6) < 1e-12);
      return reads;
    };
    const reads64: number = runSubdivided(64);
    const reads128: number = runSubdivided(128);
    assert.ok(reads128 <= 2.2 * reads64, `expected linear reads: ${reads64} -> ${reads128}`);
  });

  test("prismCell supports an arbitrary zCenter with exact cap offsets and sections", () => {
    const loop: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 0, y: 1 },
    ];
    const cell = prismCell(loop, 0.5, 1.25);
    assert.ok(cell !== null);
    assert.ok(Math.abs(cell.volume - 1) < 1e-12);
    assert.ok(Math.abs(cell.centroid.x - 1) < 1e-12);
    assert.ok(Math.abs(cell.centroid.y - 0.5) < 1e-12);
    assert.ok(Math.abs(cell.centroid.z - 1.25) < 1e-12);
    assert.ok(Math.abs(cell.sections![0]!.centre.z - 1.0) < 1e-12);
    assert.ok(Math.abs(cell.sections![1]!.centre.z - 1.5) < 1e-12);
    // Every hull face satisfies dot(normal, v) === offset for all its vertices.
    for (const face of cell.cell!.hull.faces) {
      for (const v of face.loop) {
        const plane: number =
          face.normal.x * v.x + face.normal.y * v.y + face.normal.z * v.z;
        assert.ok(Math.abs(plane - face.offset) < 1e-12);
      }
    }
    assert.equal(prismCell(loop, 0.5, Number.MAX_VALUE), null);
  });
});
