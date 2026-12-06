import type {
  IAutoMovieMesh,
  IAutoMovieMeshSeparationQuery,
  IAutoMovieMeshSeparationResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { interpolateTrianglePoint } from "../interpolation/interpolation/interpolateTrianglePoint";
import { createMeshSeparationQuery } from "./createMeshSeparationQuery";

/** The resident right triangle with legs of 2 m in z = 0, and its copy 1 m above. */
const ABOVE: readonly IAutoMovieVector3[] = [p(0, 0, 1), p(2, 0, 1), p(0, 2, 1)];

describe("createMeshSeparationQuery", () => {
  test("certifies a parallel face on its box alone and stops just short at its exact gap", () => {
    const query: IAutoMovieMeshSeparationQuery = createMeshSeparationQuery(triangle());
    const budget = { remaining: 100 };
    const proved: IAutoMovieMeshSeparationResult = query(ABOVE, { clearance: 0.5, budget });
    assert.deepEqual([proved.certified, proved.triangle, budget.remaining], [true, -1, 99]);
    const exact: IAutoMovieMeshSeparationResult = query(ABOVE, { clearance: 1, budget });
    assert.equal(exact.certified, false);
    assert.equal(exact.triangle, 0);
    assert.ok(exact.lowerBound < 1 && exact.lowerBound > 1 - 1e-12);
  });

  test("bounds contact and crossing at zero and certifies only a positive gap at zero clearance", () => {
    const query: IAutoMovieMeshSeparationQuery = createMeshSeparationQuery(triangle());
    const budget = { remaining: 100 };
    assert.equal(query([p(0.5, 0.5, -1), p(0.5, 0.5, 1)], { clearance: 0.1, budget }).lowerBound, 0);
    assert.equal(query(ABOVE, { clearance: 0, budget }).certified, true);
    assert.equal(query([p(0, 0, 0)], { clearance: 0, budget }).certified, false);
    assert.equal(query([p(0, 0, 0), p(0.5, 0.5, 1), p(1, 0.5, -1)], { clearance: 0.1, budget }).certified, false);
    // A point 1 m above at zero clearance spends one unit of work.
    const single = { remaining: 1 };
    assert.equal(query([p(0, 0, 1)], { clearance: 0, budget: single }).certified, true);
    assert.equal(single.remaining, 0);
  });

  test("owns its snapshot and reads a collapsed resident triangle as its point", () => {
    const mesh: IAutoMovieMesh = triangle();
    const query: IAutoMovieMeshSeparationQuery = createMeshSeparationQuery(mesh);
    mesh.positions.fill(100);
    mesh.indices!.fill(0);
    assert.equal(query(ABOVE, { clearance: 0.5, budget: { remaining: 100 } }).certified, true);
    const point = createMeshSeparationQuery({ ...triangle(), positions: new Array<number>(9).fill(0) });
    assert.equal(point([p(1, 0, 0)], { clearance: 0.5, budget: { remaining: 100 } }).certified, true);
  });

  test("names the lower original ordinal among tied sheets in a deep hierarchy", () => {
    const sheets: IAutoMovieMesh = { positions: [], indices: [], normals: [], uvs: [], skin: null };
    for (let at: number = 0; at < 14; at++) {
      // Sheets 0 and 13 both lie in z = 0; the rest are 10 m apart.
      const z: number = at === 0 || at === 13 ? 0 : (at - 7) * 10;
      sheets.positions.push(0, 0, z, 2, 0, z, 0, 2, z);
      sheets.indices!.push(3 * at, 3 * at + 1, 3 * at + 2);
    }
    const result = createMeshSeparationQuery(sheets)([p(0.25, 0.25, 0.5)], { clearance: 1, budget: { remaining: 100 } });
    assert.equal(result.triangle, 0);
    assert.ok(result.lowerBound > 0.5 - 1e-12 && result.lowerBound <= 0.5);
  });

  test("spends an exhausted budget to zero and leaves a refused request's budget alone", () => {
    const query: IAutoMovieMeshSeparationQuery = createMeshSeparationQuery(triangle());
    for (const remaining of [0, 1]) {
      const budget = { remaining };
      assert.throws(() => query(ABOVE, { clearance: 1, budget }), /exhausted/);
      assert.equal(budget.remaining, 0);
    }
    for (const [points, clearance, remaining, message] of [
      [[p(0, 0, 1)], -1, 5, /nonnegative requested/],
      [[p(0, 0, 1)], 0.5, -1, /nonnegative shared budget/],
      [[], 0.5, 5, /nonempty query/],
    ] as const) {
      const budget = { remaining };
      assert.throws(() => query(points, { clearance, budget }), message);
      assert.equal(budget.remaining, remaining);
    }
  });

  test("certifies a complete attachment fan on its own or shared support and refuses any other", () => {
    const query: IAutoMovieMeshSeparationQuery = createMeshSeparationQuery(triangle());
    const fan: IAutoMovieVector3[] = [p(0.5, 0.5, 0), p(0.4, 0.5, 0.1), p(0.6, 0.5, 0.1)];
    // Weights (0.5, 0.25, 0.25) on the legs of 2 m place the root at (0.5, 0.5, 0).
    const own = { triangle: 0, weights: [0.5, 0.25, 0.25], supports: [0] };
    assert.equal(query(fan, attached(own)).certified, true);
    assert.throws(() => query(fan, attached({ ...own, supports: [1] })), /attachment/);
    assert.throws(() => query(fan.slice(1), attached(own)), /attachment/);
    const square = createMeshSeparationQuery({
      ...triangle(),
      positions: [0, 0, 0, 2, 0, 0, 0, 2, 0, 2, 2, 0],
      indices: [0, 1, 2, 1, 3, 2],
    });
    const edge = { triangle: 0, weights: [0, 0.5, 0.5], supports: [0, 1] };
    assert.equal(square([p(1, 1, 0), p(0.9, 1, 0.1), p(1.1, 1, 0.1)], attached(edge)).certified, true);
  });

  test("certifies Float32-rounded attachment fans and caps a shallow one far above a steep one", () => {
    const support: IAutoMovieVector3[] = [p(0.1, 0.2, 0.7), p(0.6, 0.3, 0.1), p(0.2, 0.7, 0.1)];
    const weights: number[] = [0.25, 0.5, 0.25];
    // The binary64 seat of weights (1/4, 1/2, 1/4).
    const seat: IAutoMovieVector3 = interpolateTrianglePoint(support, weights);
    assert.ok(Math.abs(seat.x - 0.375) <= 1e-15 && Math.abs(seat.y - 0.375) <= 1e-15 && Math.abs(seat.z - 0.25) <= 1e-15);
    // The Float32-rounded support stands above that seat.
    const [a, b, c] = support.map(round) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    const det: number = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    const u: number = ((seat.x - a.x) * (c.y - a.y) - (c.x - a.x) * (seat.y - a.y)) / det;
    const v: number = ((b.x - a.x) * (seat.y - a.y) - (seat.x - a.x) * (b.y - a.y)) / det;
    assert.ok(a.z + u * (b.z - a.z) + v * (c.z - a.z) > seat.z);

    const mesh: IAutoMovieMesh = { ...triangle(), positions: support.flatMap(({ x, y, z }) => [x, y, z]) };
    const query: IAutoMovieMeshSeparationQuery = createMeshSeparationQuery(mesh, "float32");
    const attachment = { triangle: 0, weights, supports: [0] };
    const caps: number[] = [];
    for (const rise of [0.01, 1e-6]) {
      const fan: IAutoMovieVector3[] = [
        seat,
        p(seat.x + 0.01, seat.y - 0.01, seat.z + rise),
        p(seat.x + 0.0101, seat.y - 0.0101, seat.z + rise),
      ].map(round);
      const before: string = JSON.stringify({ fan, attachment, positions: mesh.positions });
      const budget = { remaining: 1000 };
      const result: IAutoMovieMeshSeparationResult = query(fan, { clearance: 0, budget, attachment });
      assert.equal(result.certified, true);
      assert.equal(JSON.stringify({ fan, attachment, positions: mesh.positions }), before);
      assert.ok(budget.remaining < 1000 && budget.remaining >= 0);
      caps.push(result.attachmentCaps[0]!.cap);
    }
    assert.ok(caps[0]! > 0 && caps[1]! > 100 * caps[0]!);
  });

  test("refuses an empty resident, a foreign vertex and coordinates past Float32", () => {
    assert.throws(() => createMeshSeparationQuery({ ...triangle(), positions: [], indices: [] }), /nonempty resident/);
    assert.throws(() => createMeshSeparationQuery({ ...triangle(), indices: [0, 1, 9] }), /vertex/);
    // 1e39 is finite in binary64 but not in Float32.
    const beyond: IAutoMovieMesh = { ...triangle(), positions: triangle().positions.map((v: number) => v * 1e39) };
    createMeshSeparationQuery(beyond);
    assert.throws(() => createMeshSeparationQuery(beyond, "float32"), /represented resident vertices/);
  });
});

function triangle(): IAutoMovieMesh {
  return { positions: [0, 0, 0, 2, 0, 0, 0, 2, 0], indices: [0, 1, 2], normals: null, uvs: null, skin: null };
}

function attached(attachment: { triangle: number; weights: number[]; supports: number[] }) {
  return { clearance: 0, budget: { remaining: 1000 }, attachment };
}

function p(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

function round({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: Math.fround(x), y: Math.fround(y), z: Math.fround(z) };
}
