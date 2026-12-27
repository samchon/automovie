import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "@automovie/config";
import type { IAutoMovieHumanSkinPoint } from "@automovie/interface";

import { prepareLocateHumanSkinPoint } from "./prepareLocateHumanSkinPoint";

describe("prepareLocateHumanSkinPoint", (): void => {
  test("one lazy chart keeps the first face across remote turns and unknown owners", () => {
    const turn = 2 * Math.PI;
    const remote = 18014398509481984 * turn;
    const coordinates = [0, 0, 0, 0, 1, 0, 0, 0, 1];
    let reads = 0;
    Object.defineProperty(coordinates, 0, { get(): number { ++reads; return 0; } });
    const locate = prepareLocateHumanSkinPoint({
      owners: ["skin", "skin"], coordinates, indices: [0, 1, 2],
    });
    assert.equal(reads, 0);
    assert.throws(() => locate({ owner: "other", station: 0.25, phase: 0 }), /no triangle/);
    assert.equal(reads, 0);
    for (const phase of [0, remote, -remote, turn, -turn, 0]) {
      const point = locate({ owner: "skin", station: 0.25, phase });
      assert.deepEqual(point.vertices, [0, 1, 2]);
      assert.deepEqual(point.weights, [0.75, 0.25, 0]);
    }
    assert.equal(reads, 1);
    for (const order of [[0, 1, 2, 3, 4, 5], [3, 4, 5, 0, 1, 2]]) {
      const mixed = prepareLocateHumanSkinPoint({
        owners: ["skin"], indices: order,
        coordinates: [...coordinates, 0, 0, remote, 0, 1, remote, 0, 0, remote],
      });
      assert.deepEqual(mixed({ owner: "skin", station: 0.25, phase: 0 }).vertices, order.slice(0, 3));
    }
  });

  test("a shared pole follows each incident meridian across the phase seam", (): void => {
    const step: number = Math.PI / 2;
    const coordinates: number[] = [0, 1, 0];
    for (let i: number = 0; i < 4; ++i)
      coordinates.push(0, 0, step * i);
    for (const order of [[0, 1, 2, 3], [3, 2, 1, 0]]) {
      const locate = prepareLocateHumanSkinPoint({
        owners: ["cap"], coordinates,
        indices: order.flatMap((i: number) => [1 + i, 1 + (i + 1) % 4, 0]),
      });
      for (let i: number = 0; i < 4; ++i) {
        const point = locate({ owner: "cap", station: 0.25, phase: step * (i + 0.5) });
        for (const v of [1 + i, 1 + (i + 1) % 4, 0]) {
          const index: number = point.vertices.indexOf(v);
          assert.ok(index >= 0);
          assert.ok(nclose(point.weights[index]!, v === 0 ? 0.25 : 0.375, 1e-12));
        }
      }
    }
  });

  test("a point inside a triangle takes its barycentric weights", (): void => {
    const locate: ReturnType<typeof prepareLocateHumanSkinPoint> = prepareLocateHumanSkinPoint({
      owners: ["skin"],
      coordinates: [0, 0, 0, 0, 1, 0, 0, 0, 1],
      indices: [0, 1, 2],
    });
    assert.deepEqual(locate({ owner: "skin", station: 0, phase: 0 }).weights, [1, 0, 0]);
    assert.deepEqual(locate({ owner: "skin", station: 0.5, phase: 0.25 }).weights, [0.25, 0.5, 0.25]);
  });

  test("a port keeps its boundary corners and interpolates only within the requested chart", (): void => {
    // The pocket owns both ends of the lid strip's last edge, across
    // the phase seam. Its third corner belongs to the strip itself.
    const locate: ReturnType<typeof prepareLocateHumanSkinPoint> = prepareLocateHumanSkinPoint({
      owners: ["strip", "pocket"],
      coordinates: [1, 1, 2 * Math.PI - 0.25, 0, 0, 0, 1, 1, 0.25],
      indices: [0, 1, 2],
    });
    const corner: IAutoMovieHumanSkinPoint = locate({
      owner: "strip",
      station: 0,
      phase: 0,
    });
    assert.equal(corner.weights[corner.vertices.indexOf(1)], 1);
    const edge: IAutoMovieHumanSkinPoint = locate({
      owner: "pocket",
      station: 0.9,
      phase: 0,
    });
    // The projected point bisects the edge. Allow roundoff from wrapping 2π.
    assert.equal(edge.weights[edge.vertices.indexOf(1)], 0);
    for (const v of [0, 2])
      assert.ok(nclose(edge.weights[edge.vertices.indexOf(v)]!, 0.5, 1e-13));
  });

  test("keeps the chart of its first query in any later order of queries", (): void => {
    const rawCoordinates: number[] = [
      0, 0, 0,
      0, 1, 0,
      0, 0, 1,
      0, 1, 1,
      0, 5, 0,
      0, 6, 0,
      0, 5, 1,
    ];
    const rawIndices: number[] = [0, 1, 2, 1, 3, 2, 4, 5, 6];
    const locate: ReturnType<typeof prepareLocateHumanSkinPoint> =
      prepareLocateHumanSkinPoint({
        owners: ["skin"],
        coordinates: rawCoordinates,
        indices: rawIndices,
      });

    const first: IAutoMovieHumanSkinPoint = locate({
      owner: "skin",
      station: 0.25,
      phase: 0.25,
    });
    assert.ok(nclose(first.weights[0], 0.5, 1e-12));
    assert.ok(nclose(first.weights[1], 0.25, 1e-12));
    assert.ok(nclose(first.weights[2], 0.25, 1e-12));

    // The chart is its own after the first query.
    rawCoordinates.fill(99);
    rawIndices.fill(0);

    // Corners and inner points in a shuffled order have their barycentric weights.
    const checks: readonly {
      station: number;
      phase: number;
      expectedVerts: readonly [number, number, number];
      expectedWeights: readonly [number, number, number];
    }[] = [
      { station: 5.25, phase: 0.25, expectedVerts: [4, 5, 6], expectedWeights: [0.5, 0.25, 0.25] },
      { station: 0.75, phase: 0.75, expectedVerts: [1, 3, 2], expectedWeights: [0.25, 0.5, 0.25] },
      { station: 0, phase: 0, expectedVerts: [0, 1, 2], expectedWeights: [1, 0, 0] },
      { station: 5, phase: 1, expectedVerts: [4, 5, 6], expectedWeights: [0, 0, 1] },
      { station: 0.25, phase: 0.25, expectedVerts: [0, 1, 2], expectedWeights: [0.5, 0.25, 0.25] },
    ];
    for (const c of checks) {
      const pt: IAutoMovieHumanSkinPoint = locate({
        owner: "skin",
        station: c.station,
        phase: c.phase,
      });
      assert.deepEqual(pt.vertices, c.expectedVerts);
      for (let k: number = 0; k < 3; ++k)
        assert.ok(nclose(pt.weights[k]!, c.expectedWeights[k]!, 1e-12));
    }
  });
});
