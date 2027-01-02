import * as AutoMovieGeometryGradedGroundOperations from "../../operations/AutoMovieGeometryGradedGroundOperations";
import type {
  IAutoMovieHeightRule,
  IAutoMovieTessellation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IGroundTriangles } from "./IGroundTriangles";
import { divideGround } from "./divideGround";

import { tessellateGround } from "./tessellateGround";

type IGradedGround = AutoMovieGeometryGradedGroundOperations.IGradedGround;
const prepareGradedGround = AutoMovieGeometryGradedGroundOperations.prepareGradedGround;

const TOLERANCE: number = 0.05;

function square(
  x: number,
  z: number,
  width: number,
  depth: number,
): IAutoMovieHeightRule.IBedCorner[] {
  return [
    { x, z },
    { x: x + width, z },
    { x: x + width, z: z + depth },
    { x, z: z + depth },
  ];
}

const rule: IAutoMovieHeightRule.IGraded = {
  kind: "graded",
  extent: { x: -10, z: 5, width: 60, depth: 41 },
  relief: {
    kind: "noise",
    seed: "0123456789abcdef",
    originX: -10,
    originZ: 5,
    mean: 2,
    amplitude: 2,
    wavelength: 25,
    octaves: 2,
    roughness: 0.4,
  },
  beds: [
    {
      polygon: square(5.3, 14.1, 9.7, 7.9),
      height: { kind: "plane", originHeight: 3, slopeX: 0, slopeZ: 0 },
      margin: 1,
      cut: 0.5,
      fill: 0.5,
    },
    {
      polygon: [
        { x: 24, z: 16 },
        { x: 40, z: 22 },
        { x: 39, z: 25 },
        { x: 23, z: 19 },
      ],
      height: { kind: "plane", originHeight: 0, slopeX: 0.08, slopeZ: 0.03 },
      margin: 0,
      cut: 0.6,
      fill: 0.4,
    },
  ],
  tolerance: TOLERANCE,
};

/** Calls back with three corners of every triangle of a mesh. */
function eachTriangle(
  { positions, indices }: IAutoMovieTessellation,
  visit: (corners: readonly (readonly number[])[]) => void,
): void {
  for (let i: number = 0; i < indices.length; i += 3)
    visit(
      [0, 1, 2].map((k: number): readonly number[] =>
        positions.slice(3 * indices[i + k]!, 3 * indices[i + k]! + 3),
      ),
    );
}

describe("tessellateGround", (): void => {
  const ground: IGradedGround = prepareGradedGround(rule);
  const triangles: IGroundTriangles = divideGround(ground);
  const meshes: readonly (IAutoMovieTessellation | null)[] = tessellateGround(
    ground,
    triangles,
    [
      { pieces: [rule.beds[1]!.polygon], drawn: true },
      { pieces: [square(-4, 30, 7, 9), square(3, 32, 5, 3)], drawn: false },
      { pieces: [square(10, 10, 20, 20)], drawn: true },
    ],
  );

  test("draws every triangle within the tolerance, facing up", (): void => {
    let worst: number = 0;
    for (const mesh of meshes)
      if (mesh !== null)
        eachTriangle(mesh, (corners: readonly (readonly number[])[]): void => {
          const [a, b, c] = corners as [number[], number[], number[]];
          const up: number =
            (b[2]! - a[2]!) * (c[0]! - a[0]!) - (b[0]! - a[0]!) * (c[2]! - a[2]!);
          assert.ok(up > 0, `${corners.join(" ")} faces down`);
          for (const [u, v] of [
            [1 / 3, 1 / 3],
            [0.5, 0.5],
            [0, 0.5],
            [0.5, 0],
            [0.2, 0.2],
            [0.7, 0.15],
            [0.1, 0.7],
          ] as const) {
            const at = (k: number): number =>
              a[k]! + u * (b[k]! - a[k]!) + v * (c[k]! - a[k]!);
            worst = Math.max(
              worst,
              Math.abs(at(1) - ground.at(at(0), at(2)).value),
            );
          }
        });
    assert.ok(worst <= TOLERANCE, `misses by ${worst}`);
    // The division is not far finer than asked for.
    assert.ok(worst >= TOLERANCE / 20, `misses by only ${worst}`);
  });

  test("gives each face its area, the earlier one where two overlap", (): void => {
    const areas: readonly number[] = meshes.map(
      (mesh: IAutoMovieTessellation | null): number => {
        let area: number = 0;
        if (mesh !== null)
          eachTriangle(mesh, ([a, b, c]): void => {
            area +=
              Math.abs(
                (b![2]! - a![2]!) * (c![0]! - a![0]!) -
                  (b![0]! - a![0]!) * (c![2]! - a![2]!),
              ) / 2;
          });
        return area;
      },
    );
    const way: number = 16 * 3 + 6 * 1;
    assert.ok(Math.abs(areas[0]! - way) < 1e-6, `${areas[0]}`);
    assert.equal(areas[1], 0);
    assert.ok(
      Math.abs(areas[0]! + areas[2]! + areas[3]! + 63 + 15 - 60 * 41) < 1e-6,
    );
  });

  test("leaves no gap: an edge has two triangles or lies on a border", (): void => {
    // Edges by their corners, whichever face a triangle belongs to.
    const edges: Map<string, readonly (readonly number[])[]> = new Map();
    const heights: Map<string, number> = new Map();
    const name = ([x, y, z]: readonly number[]): string => {
      const key: string = `${x}/${z}`;
      const known: number | undefined = heights.get(key);
      if (known === undefined) heights.set(key, y!);
      else assert.ok(Math.abs(known - y!) < 1e-9, `${key} has two heights`);
      return key;
    };
    const open: Map<string, number> = new Map();
    for (const mesh of meshes)
      if (mesh !== null)
        eachTriangle(mesh, (corners: readonly (readonly number[])[]): void => {
          for (let k: number = 0; k < 3; ++k) {
            const ends: readonly (readonly number[])[] = [
              corners[k]!,
              corners[(k + 1) % 3]!,
            ];
            const key: string = ends.map(name).sort().join(" to ");
            edges.set(key, ends);
            open.set(key, (open.get(key) ?? 0) + 1);
          }
        });
    const borders: readonly (readonly number[])[] = [
      [-10, 5, 50, 46],
      [-4, 30, 3, 39],
      [3, 32, 8, 35],
    ];
    for (const [key, count] of open) {
      if (count === 2) continue;
      assert.equal(count, 1, key);
      const ends: readonly (readonly number[])[] = edges.get(key)!;
      assert.ok(
        borders.some(([x0, z0, x1, z1]: readonly number[]): boolean =>
          [x0, x1].some((x: number | undefined): boolean =>
            ends.every((end) => Math.abs(end[0]! - x!) < 1e-6),
          ) ||
          [z0, z1].some((z: number | undefined): boolean =>
            ends.every((end) => Math.abs(end[2]! - z!) < 1e-6),
          ),
        ),
        `${key} has one triangle`,
      );
    }
  });

  test("turns its normals sharply at a bed's border and nowhere on a bed", (): void => {
    const [way]: readonly (IAutoMovieTessellation | null)[] = meshes;
    const length: number = Math.hypot(0.08, 1, 0.03);
    for (let i: number = 0; i < way!.normals.length; i += 3) {
      assert.ok(Math.abs(way!.normals[i]! + 0.08 / length) < 1e-12);
      assert.ok(Math.abs(way!.normals[i + 2]! + 0.03 / length) < 1e-12);
    }
  });

  test("draws a plane with two triangles", (): void => {
    const plain: IGradedGround = prepareGradedGround({
      ...rule,
      extent: { x: 0, z: 0, width: 8, depth: 8 },
      relief: { kind: "plane", originHeight: 1, slopeX: 0.1, slopeZ: 0.3 },
      beds: [],
    });
    const [mesh] = tessellateGround(plain, divideGround(plain), []);
    assert.equal(mesh!.indices.length, 6);
    assert.equal(mesh!.positions.length, 12);
  });

  test("bounds each triangle and turns each lattice point once when it runs out of room", (): void => {
    const [x, along] = [-10, { x: 0.6, z: 0.8 }];
    const tight: IGradedGround = prepareGradedGround({
      ...rule, extent: { x, z: 5, width: 40, depth: 40, along }, tolerance: 1e-9,
    });
    // Every bound needs the bend. Only triangles with candidate beds or
    // border error need the slope at the midpoint of the long side.
    const bounds: Map<string, number> = new Map();
    let turns: number = 0;
    const { corners, cell, miss } = divideGround({
      ...tight,
      relief: { ...tight.relief, bend: (triangle, radius) => {
        const midX = (triangle[0]! + triangle[2]!) / 2;
        const midZ = (triangle[1]! + triangle[3]!) / 2;
        const key = `${midX.toFixed(6)}/${midZ.toFixed(6)}`;
        bounds.set(key, (bounds.get(key) ?? 0) + 1);
        return tight.relief.bend?.(triangle, radius) ?? tight.relief.curvature * radius;
      } },
      extent: { z: 5, width: 40, depth: 40, along, get x() { ++turns; return x; } },
    }, 1_000);
    assert.deepEqual({ corners, cell, miss }, divideGround(tight, 1_000));

    // Two triangles at most share a long side. A drawn one that the division never reached is bounded as well.
    assert.equal(Math.max(...bounds.values()), 2);
    const points: Set<string> = new Set();
    for (let i: number = 0; i < corners.length; i += 6) {
      const [ax, az, bx, bz, cx, cz] = corners.slice(i, i + 6) as [number, number, number, number, number, number];
      for (const point of [[ax, az], [bx, bz], [cx, cz]]) points.add(point.join("/"));
      const [u, v] = [(ax + bx) / 2 * cell, (az + bz) / 2 * cell];
      const key: string = `${(x + along.x * u - along.z * v).toFixed(6)}/${(5 + along.z * u + along.x * v).toFixed(6)}`;
      assert.ok(bounds.has(key), `${key} is drawn without a bound`);
    }
    // Four parcel-corner turns occur once up front to hoist groundClipDistance across all triangles.
    assert.equal(turns, points.size + 4);
  });

  test("draws the ground as fine as there is room for and tells by how much it misses", (): void => {
    const tight: IGradedGround = prepareGradedGround({ ...rule, beds: [], tolerance: 1e-9 });
    const few: IGroundTriangles = divideGround(tight, 1_000);
    const more: IGroundTriangles = divideGround(tight, 10_000);
    assert.equal(triangles.miss, null);
    assert.ok(few.miss !== null && more.miss !== null);
    assert.ok(few.corners.length <= 6 * 2_002 && more.corners.length > few.corners.length);
    // Ten times as many triangles are about a tenth of the size, and a bend misses by the square of their sides.
    assert.ok(more.miss < few.miss / 3, `${more.miss} m after ${few.miss} m`);
    const [mesh] = tessellateGround(tight, few, []);
    // The mesh stays whole, and no point of it lies further from the rule than was told.
    let area: number = 0;
    eachTriangle(mesh!, (corners): void => {
      const [a, b, c] = corners as [number[], number[], number[]];
      area += Math.abs((b[0]! - a[0]!) * (c[2]! - a[2]!) - (b[2]! - a[2]!) * (c[0]! - a[0]!)) / 2;
      const [px, py, pz]: number[] = [0, 1, 2].map((k: number): number => (a[k]! + b[k]! + c[k]!) / 3);
      assert.ok(Math.abs(tight.at(px!, pz!).value - py!) <= few.miss! + 1e-12);
    });
    assert.ok(Math.abs(area - rule.extent.width * rule.extent.depth) < 1e-6);
  });

  test("indexes beds and faces without per-vertex bed indexOf scans and preserves face precedence (MX43)", (): void => {
    const manyBeds: IAutoMovieHeightRule.IBed[] = Array.from({ length: 16 }, (_, i) => {
      const col: number = i % 4;
      const row: number = Math.floor(i / 4);
      return {
        polygon: square(col * 10 + 1, row * 10 + 1, 3, 3),
        height: { kind: "plane" as const, originHeight: 1, slopeX: 0, slopeZ: 0 },
        margin: 0,
        cut: 0.5,
        fill: 0.5,
      };
    });
    const base: IGradedGround = prepareGradedGround({
      kind: "graded",
      extent: { x: 0, z: 0, width: 40, depth: 40 },
      relief: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
      beds: manyBeds,
      tolerance: 0.05,
    });
    const divided: IGroundTriangles = divideGround(base);
    let bedIndexOfCalls: number = 0;
    const proxiedBeds = new Proxy(base.beds, {
      get(target, prop, receiver) {
        if (prop === "indexOf") {
          return (...args: Parameters<typeof target.indexOf>) => {
            ++bedIndexOfCalls;
            return target.indexOf(...args);
          };
        }
        return Reflect.get(target, prop, receiver);
      },
    });
    const faces = [
      { pieces: [square(1, 1, 6, 6)], drawn: true },
      { pieces: [square(4, 1, 6, 6)], drawn: true },
    ];
    const refMeshes = tessellateGround(base, divided, faces);
    const fastMeshes = tessellateGround({ ...base, beds: proxiedBeds }, divided, faces);
    assert.deepEqual(fastMeshes, refMeshes);
    assert.equal(bedIndexOfCalls, 0);
    // Control: earlier overlapping face owns the shared 3x6 strip (area 36 vs 18).
    const areaOf = (mesh: IAutoMovieTessellation | null): number => {
      let sum: number = 0;
      if (mesh !== null)
        eachTriangle(mesh, ([a, b, c]) => {
          sum += Math.abs((b![2]! - a![2]!) * (c![0]! - a![0]!) - (b![0]! - a![0]!) * (c![2]! - a![2]!)) / 2;
        });
      return sum;
    };
    assert.ok(Math.abs(areaOf(fastMeshes[0]!) - 36) < 1e-6);
    assert.ok(Math.abs(areaOf(fastMeshes[1]!) - 18) < 1e-6);
  });
});
