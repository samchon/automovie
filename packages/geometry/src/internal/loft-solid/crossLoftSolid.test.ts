import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { powBinary64 } from "../binary64/binary64Operations";
import type { ILoftSolid } from "./ILoftSolid";
import { sortTriangleHierarchy } from "../test/sortTriangleHierarchy";
import { crossLoftSolid } from "./crossLoftSolid";
import { prepareLoftSolid } from "./prepareLoftSolid";

function closedBox(half: number): ILoftSolid {
  const ring = (y: number): AutoMovieVector3Tuple[] => [
    [-half, y, -half],
    [half, y, -half],
    [half, y, half],
    [-half, y, half],
  ];
  return prepareLoftSolid({
    detail: half / 2,
    rows: [ring(-half), ring(0), ring(half)],
    start: [0, -half, 0],
    end: [0, half, 0],
    corners: [0, 1, 2, 3],
  });
}

function twoTriangleSquare(
  minX: number = 0,
  minY: number = 0,
  maxX: number = 1,
  maxY: number = 1,
): ILoftSolid {
  // Flat z = 0 square [minX, maxX] x [minY, maxY] split along diagonal,
  // exercising flat AABBs, shared interior edge, and exact endpoint inclusivity.
  const positions: Float64Array = Float64Array.of(
    minX, minY, 0,
    maxX, minY, 0,
    maxX, maxY, 0,
    minX, maxY, 0,
  );
  const triangles: number[] = [0, 1, 2, 0, 2, 3];
  const { nodes, bounds, triangles: ordered } = sortTriangleHierarchy(positions, triangles);
  return {
    positions,
    normals: Float64Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1),
    triangles: ordered,
    charts: new Float64Array(8),
    period: 0,
    detail: 0.5,
    rise: 0,
    nodes,
    bounds,
    dipoles: new Float64Array((nodes.length / 2) * 16),
  };
}

function collectAllLeaves(nodes: Int32Array): Int32Array {
  const leaves: number[] = [];
  for (let i: number = 0; i < nodes.length / 2; ++i) {
    if (nodes[2 * i + 1]! < 0) leaves.push(i);
  }
  return Int32Array.from(leaves);
}

describe("crossLoftSolid", (): void => {
  test("computes exact signed crossings across all 8 octants, parallel axes, and leaves parity", (): void => {
    const solid: ILoftSolid = closedBox(2);
    const allLeaves: Int32Array = collectAllLeaves(solid.nodes);
    // Inside origin -> strictly outside across all 8 octants: net +1 exit.
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const tx: number = sx * 5.3;
          const ty: number = sy * 4.7;
          const tz: number = sz * 6.1;
          const bvhOut: number = crossLoftSolid(solid, 0, 0.1, -0.2, 0.15, tx, ty, tz);
          const leafOut: number = crossLoftSolid(solid, 0, 0.1, -0.2, 0.15, tx, ty, tz, allLeaves);
          assert.equal(bvhOut, 1);
          assert.equal(leafOut, 1);
          // Reversed segment enters the closed box: net -1.
          assert.equal(crossLoftSolid(solid, 0, tx, ty, tz, 0.1, -0.2, 0.15), -1);
          assert.equal(crossLoftSolid(solid, 0, tx, ty, tz, 0.1, -0.2, 0.15, allLeaves), -1);
        }
      }
    }
    // Axis-parallel rays (including -0 components) keep exact signed crossings.
    for (const [tx, ty, tz] of [
      [5, 0, -0],
      [-5, -0, 0],
      [0, 5, 0],
      [-0, -5, -0],
      [0, 0, 5],
      [0, 0, -5],
    ] as const) {
      assert.equal(crossLoftSolid(solid, 0, 0, 0, 0, tx, ty, tz), 1);
      assert.equal(crossLoftSolid(solid, 0, 0, 0, 0, tx, ty, tz, allLeaves), 1);
      assert.equal(crossLoftSolid(solid, 0, tx, ty, tz, 0, 0, 0), -1);
    }
    // Segments passing completely through or outside yield net 0; remote miss reads zero triangles.
    assert.equal(crossLoftSolid(solid, 0, -5, 0.2, -0.3, 5, -0.1, 0.4), 0);
    let triangleReads: number = 0;
    const tracked: ILoftSolid = {
      ...solid,
      triangles: new Proxy(solid.triangles, {
        get(target: Int32Array, prop: string | symbol): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++triangleReads;
          return Reflect.get(target, prop, target);
        },
      }),
    };
    assert.equal(crossLoftSolid(tracked, 0, 4, 4, 4, 9, 8, 7), 0);
    assert.equal(triangleReads, 0);
  });

  test("preserves watertight shared-edge hits, flat-box subnormals, and (0, 1] endpoint inclusivity", (): void => {
    const square: ILoftSolid = twoTriangleSquare(0, 0, 1, 1);
    const centeredSquare: ILoftSolid = twoTriangleSquare(-0.5, -0.5, 0.5, 0.5);
    const allLeaves: Int32Array = collectAllLeaves(square.nodes);
    const centeredLeaves: Int32Array = collectAllLeaves(centeredSquare.nodes);

    // Watertight shared diagonal edge at (0.5, 0.5, 0) counts exactly once (not 0 or 2).
    assert.equal(crossLoftSolid(square, 0, 0.5, 0.5, -1, 0.5, 0.5, 1), 1);
    assert.equal(crossLoftSolid(square, 0, 0.5, 0.5, -1, 0.5, 0.5, 1, allLeaves), 1);
    assert.equal(crossLoftSolid(square, 0, 0.5, 0.5, 1, 0.5, 0.5, -1), -1);

    // True non-absorbed subnormal dx/dy with infinite reciprocal: starts at 0 so
    // `dx = tiny !== 0` and `1 / dx === Infinity` genuinely exercise the fallback path.
    const tiny: number = powBinary64(2, -1050);
    assert.notEqual(tiny, 0);
    assert.equal(1 / tiny, Infinity);
    assert.equal(crossLoftSolid(centeredSquare, 0, 0, 0, -1, tiny, -tiny, 1), 1);
    assert.equal(
      crossLoftSolid(centeredSquare, 0, 0, 0, -1, tiny, -tiny, 1, centeredLeaves),
      1,
    );
    // Remote subnormal segment misses cleanly via padded segment AABB with zero triangle reads.
    const offsetSquare: ILoftSolid = twoTriangleSquare(2, 2, 3, 3);
    let missReads: number = 0;
    const trackedOffset: ILoftSolid = {
      ...offsetSquare,
      triangles: new Proxy(offsetSquare.triangles, {
        get(target: Int32Array, prop: string | symbol): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++missReads;
          return Reflect.get(target, prop, target);
        },
      }),
    };
    assert.equal(crossLoftSolid(trackedOffset, 0, 0, 0, -1, tiny, tiny, 1), 0);
    assert.equal(missReads, 0);

    // Endpoint inclusivity: share === 0 (starting on plane) excluded; share === 1 (ending on plane) included.
    assert.equal(crossLoftSolid(square, 0, 0.25, 0.25, 0, 0.25, 0.25, 1), 0);
    assert.equal(crossLoftSolid(square, 0, 0.25, 0.25, -1, 0.25, 0.25, 0), 1);
    assert.equal(crossLoftSolid(square, 0, 0.25, 0.25, 0, 0.25, 0.25, 0), 0);
  });
});
