import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import { readGeometryRefusal } from "../test/engine/geometry/readGeometryRefusal";

import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector2Tuple, IAutoMovieResult, IAutoMovieGeometryError } from "@automovie/interface";

import { insertSolidMeshPoints } from "./insertSolidMeshPoints";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";

const readGeometryFailureReason = AutoMovieGeometryResultOperations.readGeometryFailureReason;
const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

type Triangle = IAutoMovieSolidMeshPlan.ITriangle;

describe("insertSolidMeshPoints", () => {
  // A square split along its diagonal 0-2, counterclockwise, and one candidate vertex 4.
  function chart(point: AutoMovieVector2Tuple): ReadonlyMap<number, AutoMovieVector2Tuple> {
    return new Map<number, AutoMovieVector2Tuple>([
      [0, [0, 0]],
      [1, [4, 0]],
      [2, [4, 4]],
      [3, [0, 4]],
      [4, point],
    ]);
  }
  const halves: Triangle[] = [
    { vertices: [0, 1, 2], lifts: [0, 0, 0] },
    { vertices: [0, 2, 3], lifts: [0, 0, 0] },
  ];
  const around: Triangle[] = [
    { vertices: [4, 0, 1], lifts: [0, 0, 0] },
    { vertices: [4, 1, 2], lifts: [0, 0, 0] },
    { vertices: [4, 2, 3], lifts: [0, 0, 0] },
    { vertices: [4, 3, 0], lifts: [0, 0, 0] },
  ];
  const keepAll = (): boolean => true;

  function reasonOf(result: IAutoMovieResult<unknown, IAutoMovieGeometryError>): string {
    assert.ok(result.success === false);
    return readGeometryFailureReason(result);
  }

  test("refuses a period that is not positive", () => {
    for (const period of [0, -2])
      assert.deepEqual(readGeometryRefusal(insertSolidMeshPoints(chart([3, 1]), [], halves, keepAll, period)), "interior insertion needs a positive period");
  });

  test("returns a copy of the triangles when no vertex is to be inserted", () => {
    const result = insertSolidMeshPoints(chart([3, 1]), [], halves, (): boolean => false);
    assert.deepEqual(result, { success: true, value: halves });
    assert.ok(result.success && result.value[0] !== halves[0] && result.value[0]!.vertices !== halves[0]!.vertices);
  });

  test("skips a vertex a constraint names", () => {
    const result = insertSolidMeshPoints(chart([3, 1]), [{ a: 4, b: 0, turn: 0 }], halves, keepAll);
    assert.deepEqual(result, { success: true, value: halves });
  });

  test("splits the triangle holding a strict interior point and widens to its cavity", () => {
    assert.deepEqual(insertSolidMeshPoints(chart([3, 1]), [], halves, keepAll), {
      success: true,
      value: around,
    });
  });

  test("keeps a neighbour whose circumcircle misses the point", () => {
    // A flat triangle, and beside it one whose circumcircle passes far from the point.
    const flat: ReadonlyMap<number, AutoMovieVector2Tuple> = new Map<number, AutoMovieVector2Tuple>([
      [0, [0, 0]],
      [1, [10, 0]],
      [2, [5, 1]],
      [3, [-1, 8]],
      [4, [5, 0.5]],
    ]);
    assert.deepEqual(insertSolidMeshPoints(flat, [], halves, keepAll), {
      success: true,
      value: [
        halves[1],
        { vertices: [4, 0, 1], lifts: [0, 0, 0] },
        { vertices: [4, 1, 2], lifts: [0, 0, 0] },
        { vertices: [4, 2, 0], lifts: [0, 0, 0] },
      ],
    });
  });

  test("does not cross a source edge, though the circumcircle beyond it holds the point", () => {
    assert.deepEqual(insertSolidMeshPoints(chart([3, 1]), [{ a: 0, b: 2, turn: 0 }], halves, keepAll), {
      success: true,
      value: [
        halves[1],
        { vertices: [4, 0, 1], lifts: [0, 0, 0] },
        { vertices: [4, 1, 2], lifts: [0, 0, 0] },
        { vertices: [4, 2, 0], lifts: [0, 0, 0] },
      ],
    });
  });

  test("joins a point on an unconstrained diagonal to the four corners", () => {
    assert.deepEqual(insertSolidMeshPoints(chart([2, 2]), [], halves, keepAll), {
      success: true,
      value: around,
    });
  });

  test("passes the point to keeps by its chart coordinates", () => {
    const seen: [number, number][] = [];
    insertSolidMeshPoints(chart([3, 1]), [], halves, (u: number, v: number): boolean => {
      seen.push([u, v]);
      return false;
    });
    assert.deepEqual(seen, [[3, 1]]);
  });

  test("refuses a point outside every triangle", () => {
    assert.ok(
      reasonOf(insertSolidMeshPoints(chart([10, 10]), [], halves, keepAll)).startsWith(
        "kept interior point has no unique manifold containing population; diagnostic=",
      ),
    );
  });

  test("refuses a point on an unshared boundary", () => {
    assert.ok(
      reasonOf(insertSolidMeshPoints(chart([2, 0]), [], halves, keepAll)).startsWith(
        "interior point hits an unshared boundary without an authoritative subdivision; diagnostic=",
      ),
    );
  });

  test("refuses a point on a source-edge diagonal", () => {
    assert.ok(
      reasonOf(insertSolidMeshPoints(chart([2, 2]), [{ a: 0, b: 2, turn: 0 }], halves, keepAll)).startsWith(
        "interior point needs an authoritative source-edge subdivision; diagnostic=",
      ),
    );
  });

  test("refuses a point coinciding with an existing vertex", () => {
    assert.ok(
      reasonOf(insertSolidMeshPoints(chart([4, 0]), [], halves, keepAll)).startsWith(
        "interior point coincides with another authoritative vertex; diagnostic=",
      ),
    );
  });

  // Replaces legacy test_engine_geometry_solid_mesh_insert_collinear (#4818).
  test("inserts grid points that round off an existing diagonal onto alternating sides without collinear triangles", () => {
    const a: AutoMovieVector2Tuple = [20.916666666666668, 2.7791011935602015];
    const b: AutoMovieVector2Tuple = [22.15, 2.5374402202071407];
    const onLine: AutoMovieVector2Tuple[] = [
      [21.225, 2.7186859502219365],
      [21.533333333333335, 2.6582707068836706],
      [21.84166666666667, 2.5978554635454056],
    ];
    const vertices: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map([
      [0, a],
      [1, b],
      [2, [22.15, 2.9]],
      [3, [20.916666666666668, 2.4]],
      ...onLine.map(
        (point: AutoMovieVector2Tuple, k: number): [number, AutoMovieVector2Tuple] => [
          4 + k,
          point,
        ],
      ),
    ]);
    assert.deepEqual(
      onLine.map((point: AutoMovieVector2Tuple): number => orientSolidChart(a, b, point)),
      [1, -1, 1],
    );
    const triangles: Triangle[] = [
      { vertices: [0, 1, 2], lifts: [0, 0, 0] },
      { vertices: [1, 0, 3], lifts: [0, 0, 0] },
    ];
    const area = (triangle: Triangle): number => {
      const [p, q, r] = triangle.vertices.map(
        (id: number): Readonly<AutoMovieVector2Tuple> => vertices.get(id)!,
      ) as [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple];
      return ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2;
    };
    const inserted: IAutoMovieResult<Triangle[], IAutoMovieGeometryError, null> = insertSolidMeshPoints(
      vertices,
      [],
      triangles,
      keepAll,
    );
    assert.ok(inserted.success, inserted.success ? "" : readGeometryFailureReason(inserted));
    if (!inserted.success) return;
    assert.equal(inserted.value.length, 8);
    assert.ok(
      nclose(
        inserted.value.reduce((sum: number, triangle: Triangle): number => sum + area(triangle), 0),
        triangles.reduce((sum: number, triangle: Triangle): number => sum + area(triangle), 0),
        1e-6,
      ),
    );
    const line: Set<number> = new Set([0, 1, 4, 5, 6]);
    assert.ok(
      inserted.value.every(
        (triangle: Triangle): boolean =>
          !triangle.vertices.every((id: number): boolean => line.has(id)),
      ),
    );
    assert.ok(
      inserted.value.every(
        (triangle: Triangle): boolean =>
          !(triangle.vertices.includes(0) && triangle.vertices.includes(1)),
      ),
    );
  });

  test("locates periodic interior point across shifted sheets while rejecting disjoint u bands", (): void => {
    const period: number = 6;
    const vertices: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map([
      [0, [0, 5]],
      [1, [2, 5]],
      [2, [2, 1]],
      [3, [0, 1]],
      [4, [4, 5]],
      [5, [6, 5]],
      [6, [6, 1]],
      [7, [4, 1]],
      [8, [5, 0.25]],
    ]);
    const triangles: Triangle[] = [
      { vertices: [0, 1, 2], lifts: [0, 0, 1] },
      { vertices: [0, 2, 3], lifts: [0, 1, 1] },
      { vertices: [4, 5, 6], lifts: [0, 0, 1] },
      { vertices: [4, 6, 7], lifts: [0, 1, 1] },
    ];
    const inserted: IAutoMovieResult<Triangle[], IAutoMovieGeometryError, null> =
      insertSolidMeshPoints(vertices, [], triangles, keepAll, period);
    assert.ok(
      inserted.success,
      inserted.success ? "" : readGeometryFailureReason(inserted),
    );
    if (!inserted.success) return;
    assert.equal(inserted.value.length, 6);
    assert.ok(
      inserted.value.some((triangle: Triangle): boolean =>
        triangle.vertices.includes(8),
      ),
    );
  });

  test("inserts 1,225 interior grid points into a square preserving Euler count and total area", (): void => {
    const side: number = 35;
    const vertices: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map([
      [0, [0, 0]],
      [1, [1, 0]],
      [2, [1, 1]],
      [3, [0, 1]],
    ]);
    let nextId: number = 4;
    for (let i: number = 1; i <= side; ++i)
      for (let j: number = 1; j <= side; ++j)
        vertices.set(nextId++, [i / (side + 1), j / (side + 1)]);
    const constraints = [
      { a: 0, b: 1, turn: 0 },
      { a: 1, b: 2, turn: 0 },
      { a: 2, b: 3, turn: 0 },
      { a: 3, b: 0, turn: 0 },
    ];
    const baseTriangles: Triangle[] = [
      { vertices: [0, 1, 2], lifts: [0, 0, 0] },
      { vertices: [0, 2, 3], lifts: [0, 0, 0] },
    ];
    const inserted: IAutoMovieResult<Triangle[], IAutoMovieGeometryError, null> =
      insertSolidMeshPoints(vertices, constraints, baseTriangles, keepAll);
    assert.ok(inserted.success, inserted.success ? "" : readGeometryFailureReason(inserted));
    if (!inserted.success) return;
    assert.equal(inserted.value.length, 2 + 2 * side * side);
    let totalArea: number = 0;
    for (const tri of inserted.value) {
      const p0 = vertices.get(tri.vertices[0])!;
      const p1 = vertices.get(tri.vertices[1])!;
      const p2 = vertices.get(tri.vertices[2])!;
      const area: number = ((p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0])) / 2;
      assert.ok(area > 0);
      totalArea += area;
    }
    assert.ok(nclose(totalArea, 1, 1e-12));
  });
});
