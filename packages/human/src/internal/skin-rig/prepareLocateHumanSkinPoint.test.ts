import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "@automovie/config";
import type { IAutoMovieHumanSkinPoint } from "@automovie/interface";

import { prepareLocateHumanSkinPoint } from "./prepareLocateHumanSkinPoint";

describe("prepareLocateHumanSkinPoint", (): void => {
  test("builds the chart once on the first attachment query", (): void => {
    let scans: number = 0;
    const indices: ArrayLike<number> = {
      get length(): number {
        ++scans;
        return 3;
      },
      0: 0,
      1: 1,
      2: 2,
    };
    const locate: ReturnType<typeof prepareLocateHumanSkinPoint> = prepareLocateHumanSkinPoint({
      owners: ["skin"],
      coordinates: [0, 0, 0, 0, 1, 0, 0, 0, 1],
      indices,
    });
    assert.equal(scans, 0);
    const a: IAutoMovieHumanSkinPoint = locate({ owner: "skin", station: 0, phase: 0 });
    const first: number = scans;
    assert.ok(first > 0);
    assert.deepEqual(a.weights, [1, 0, 0]);
    const b: IAutoMovieHumanSkinPoint = locate({ owner: "skin", station: 0.5, phase: 0.25 });
    assert.deepEqual(b.weights, [0.25, 0.5, 0.25]);
    assert.equal(scans, first);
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

  test("closure-prepare guard: returned locate() performs zero index or coordinate reads after initial lazy build", (): void => {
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
    let indexReads: number = 0;
    let coordReads: number = 0;
    const trackedIndices: ArrayLike<number> = new Proxy(rawIndices, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && Number.isInteger(Number(prop)))
          ++indexReads;
        return Reflect.get(target, prop);
      },
    });
    const trackedCoords: ArrayLike<number> = new Proxy(rawCoordinates, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && Number.isInteger(Number(prop)))
          ++coordReads;
        return Reflect.get(target, prop);
      },
    });

    const locate: ReturnType<typeof prepareLocateHumanSkinPoint> =
      prepareLocateHumanSkinPoint({
        owners: ["skin"],
        coordinates: trackedCoords,
        indices: trackedIndices,
      });
    assert.equal(indexReads, 0);
    assert.equal(coordReads, 0);

    // First query builds the frozen chart index once.
    const first: IAutoMovieHumanSkinPoint = locate({
      owner: "skin",
      station: 0.25,
      phase: 0.25,
    });
    assert.ok(nclose(first.weights[0], 0.5, 1e-12));
    assert.ok(nclose(first.weights[1], 0.25, 1e-12));
    assert.ok(nclose(first.weights[2], 0.25, 1e-12));
    const idxAfterFirst: number = indexReads;
    const coordAfterFirst: number = coordReads;
    assert.ok(idxAfterFirst > 0 && coordAfterFirst > 0);

    // Subsequent exact-vertex and off-vertex queries must never touch raw mesh arrays again.
    for (let k: number = 0; k < 20; ++k) {
      const s: number = k % 2 === 0 ? 0 : 0.1 + k * 0.03;
      const ph: number = k % 2 === 0 ? 0 : 0.15 + k * 0.02;
      const pt: IAutoMovieHumanSkinPoint = locate({
        owner: "skin",
        station: s,
        phase: ph,
      });
      assert.ok(
        nclose(pt.weights[0] + pt.weights[1] + pt.weights[2], 1, 1e-12),
      );
    }
    assert.equal(indexReads, idxAfterFirst);
    assert.equal(coordReads, coordAfterFirst);
  });
});
