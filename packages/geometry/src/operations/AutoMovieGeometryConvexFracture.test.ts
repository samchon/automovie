import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieGeometryConvexFracture,
  AutoMovieGeometryMeshInspectionOperations,
} from "../index";
import type { IAutoMovieMeshTopology, IAutoMovieVector3 } from "@automovie/interface";


test("AutoMovieGeometryConvexFracture partitions authored convex bodies into closed cells with conserved measure", (): void => {
  function check(
    shards: readonly AutoMovieGeometryConvexFracture.IShard[],
    volumes: readonly number[],
  ): void {
    assert.deepStrictEqual(shards.length, volumes.length, "one shard per site");
    for (const [index, shard] of shards.entries()) {
      const topology: IAutoMovieMeshTopology =
        AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(shard.mesh);
      assert.deepStrictEqual(shard.site, index, "site ordinal retained");
      assert(
        topology.watertight &&
          topology.degenerate === 0 &&
          nclose(topology.volume, volumes[index]!, 1e-12),
        "closed outward volume in cubic metres",
      );
    }
  }

  const corners: IAutoMovieVector3[] = [];
  for (let corner: number = 0; corner < 8; corner++)
    corners.push({ x: corner & 1, y: (corner >> 1) & 1, z: (corner >> 2) & 1 });
  function partition(sites: readonly IAutoMovieVector3[]): AutoMovieGeometryConvexFracture.IShard[] {
    const result = AutoMovieGeometryConvexFracture.partition(corners, sites);
    assert.ok(result.success);
    return result.value;
  }

  const left: IAutoMovieVector3 = { x: 0.25, y: 0.5, z: 0.5 };
  const right: IAutoMovieVector3 = { x: 0.75, y: 0.5, z: 0.5 };
  const halves: AutoMovieGeometryConvexFracture.IShard[] =
    partition([left, right]);
  check(halves, [0.5, 0.5]);
  const axis: number = 0;
  assert(
    halves.every((shard: AutoMovieGeometryConvexFracture.IShard): boolean => {
      const xs: number[] = Array.from(shard.mesh.positions).filter(
        (_: number, index: number): boolean => index % 3 === axis,
      );
      return (
        xs.includes(0.5) &&
        xs.every((value: number): boolean =>
          shard.site === 0 ? value <= 0.5 : value >= 0.5,
        )
      );
    }),
    "the x bisector belongs to both closed meshes and separates their interiors",
  );

  const sites: readonly IAutoMovieVector3[] = [
    { x: 0.25, y: 0.25, z: 0.5 },
    { x: 0.75, y: 0.25, z: 0.5 },
    { x: 0.25, y: 0.75, z: 0.5 },
    { x: 0.75, y: 0.75, z: 0.5 },
  ];
  check(
    partition([sites[0]!, sites[3]!]),
    [0.5, 0.5],
  );
  const quarters: AutoMovieGeometryConvexFracture.IShard[] =
    partition(sites);
  check(quarters, [0.25, 0.25, 0.25, 0.25]);
  assert.deepStrictEqual(
    partition(sites),
    quarters,
    "repeated sites and hull replay the same meshes and shard order",
  );
  const duplicate = AutoMovieGeometryConvexFracture.partition(corners, [left, left]);
  assert.ok(!duplicate.success && duplicate.value === null);
  assert.equal(duplicate.errors[0]?.path, "$input.sites[1]");
  assert.match(duplicate.errors[0]!.reason, /sites must be distinct/);
  const outside = AutoMovieGeometryConvexFracture.partition(corners, [left, { ...right, x: 2 }]);
  assert.ok(!outside.success && outside.value === null);
  assert.equal(outside.errors[0]?.path, "$input.sites[1]");
  assert.match(outside.errors[0]!.reason, /site lies outside/);
  // The bisector reaches y = 2/3 and 1/3, which binary64 cannot hold.
  check(
    partition([
      { x: 0.25, y: 0.125, z: 0.5 },
      { x: 0.75, y: 0.875, z: 0.5 },
    ]),
    [0.5, 0.5],
  );
  // The bisector reaches y = 5/8 and 7/24 at x = 0 and x = 1.
  check(
    partition([
      { x: 0.25, y: 0.125, z: 0.5 },
      { x: 0.5, y: 0.875, z: 0.5 },
    ]),
    [11 / 24, 13 / 24],
  );
});

test("AutoMovieGeometryConvexFracture partitions turned and many-sided hulls whose faces are planar only up to rounding", (): void => {
  // A turn by the unit quaternion (0.1, -0.5, 0.3, sqrt(0.65)) and a shift.
  const [x, y, z, w]: readonly [number, number, number, number] = [0.1, -0.5, 0.3, Math.sqrt(0.65)];
  const turn = (p: readonly number[]): IAutoMovieVector3 => ({
    x: (1 - 2 * (y * y + z * z)) * p[0]! + 2 * (x * y - w * z) * p[1]! + 2 * (x * z + w * y) * p[2]! + 0.3,
    y: 2 * (x * y + w * z) * p[0]! + (1 - 2 * (x * x + z * z)) * p[1]! + 2 * (y * z - w * x) * p[2]! + 1.1,
    z: 2 * (x * z - w * y) * p[0]! + 2 * (y * z + w * x) * p[1]! + (1 - 2 * (x * x + y * y)) * p[2]! - 0.7,
  });
  const box: number[][] = Array.from({ length: 8 }, (_: unknown, i: number): number[] => [
    i & 1 ? 0.5 : -0.5, i & 2 ? 0.3 : -0.3, i & 4 ? 0.1 : -0.1,
  ]);
  const sides: number = 12;
  const drum: number[][] = Array.from({ length: 2 * sides }, (_: unknown, i: number): number[] => [
    0.2 * Math.cos((2 * Math.PI * (i >> 1)) / sides), i & 1 ? 0.5 : -0.5, 0.2 * Math.sin((2 * Math.PI * (i >> 1)) / sides),
  ]);
  // Four faces of a cuboctahedron meet in every corner, so rounding splits it.
  const cuboctahedron: number[][] = [];
  for (const a of [-0.4, 0.4])
    for (const b of [-0.4, 0.4])
      cuboctahedron.push([a, b, 0], [a, 0, b], [0, a, b]);
  const sites: IAutoMovieVector3[] = [[0.05, 0.1, 0.02], [-0.1, -0.2, 0.05], [0.08, -0.05, -0.06], [-0.03, 0.22, -0.01]].map(turn);
  const bodies: [number[][], number][] = [
    [box, 1 * 0.6 * 0.2],
    [drum, (sides / 2) * 0.04 * Math.sin((2 * Math.PI) / sides)],
    // The cube of half width 0.4 loses eight corners of a sixth of 0.4 cubed.
    [cuboctahedron, 0.8 ** 3 - (8 / 6) * 0.4 ** 3],
  ];
  for (const [body, volume] of bodies) {
    const result = AutoMovieGeometryConvexFracture.partition(body.map(turn), sites);
    assert.ok(result.success);
    assert.deepEqual(result.value.map((shard) => shard.site), [0, 1, 2, 3]);
    let sum: number = 0;
    for (const shard of result.value) {
      const topology: IAutoMovieMeshTopology =
        AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(shard.mesh);
      assert.ok(topology.watertight && topology.degenerate === 0);
      sum += topology.volume;
    }
    assert.ok(nclose(sum, volume, 1e-12), `${sum} vs ${volume}`);
  }
});
