import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";


import type { IConstructionSeedGrid } from "./IConstructionSeedGrid";
import { createConstructionSeedsNearest } from "./createConstructionSeedsNearest";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

describe("createConstructionSeedsNearest", () => {
  const jet: IAutoMovieSolidSurface["jet"] = (u, v) => ({
    success: true,
    value: {
      p: [u, v, 0],
      u: [1, 0, 0],
      v: [0, 1, 0],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    },
  });

  test("finds the nearest point of the 17 x 32 grid over the domain and period", () => {
    // Domain [0, 16] and period 32 put the grid on whole numbers.
    const plane: IAutoMovieSolidSurface = { name: "plane", orientation: 1, domain: [0, 16], period: 32, jet };
    assert.deepEqual(requireGeometryValue(createConstructionSeedsNearest(plane, [3.4, 7.6, 5])), [3, 8]);
  });

  test("keeps the first of equally near grid points", () => {
    const plane: IAutoMovieSolidSurface = { name: "plane", orientation: 1, domain: [0, 16], period: 32, jet };
    assert.deepEqual(requireGeometryValue(createConstructionSeedsNearest(plane, [3.5, 8, 0])), [3, 8]);
  });

  test("reads the unit chart without a domain or period", () => {
    const plane: IAutoMovieSolidSurface = { name: "plane", orientation: 1, jet };
    assert.deepEqual(requireGeometryValue(createConstructionSeedsNearest(plane, [0.5, 0.25, 0])), [0.5, 0.25]);
    assert.deepEqual(requireGeometryValue(createConstructionSeedsNearest(plane, [2, 2, 0])), [1, 0.96875]);
  });

  test("retains the source refusal when no coarse seed can be realized", () => {
    const failure: ReturnType<IAutoMovieSolidSurface["jet"]> = refuseGeometry(
      "surface",
      "The chart cannot be sampled.",
      { path: "$input.chart" },
    );
    const surface: IAutoMovieSolidSurface = {
      name: "refused",
      orientation: 1,
      jet: () => failure,
    };
    assert.strictEqual(createConstructionSeedsNearest(surface, [0, 0, 0]), failure);
  });

  test("reuses a call-scoped coarse grid cache across repeated host queries with identical results", (): void => {
    let jetCalls: number = 0;
    const plane: IAutoMovieSolidSurface = {
      name: "plane",
      orientation: 1,
      domain: [0, 16],
      period: 32,
      jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        jetCalls += 1;
        return jet(u, v);
      },
    };
    const cache: Map<IAutoMovieSolidSurface, IConstructionSeedGrid> = new Map();
    const queries: readonly [number, number, number][] = [
      [3.4, 7.6, 5],
      [3.5, 8, 0],
      [12.2, 21.9, -3],
    ];
    for (const q of queries) {
      const cached: [number, number] = requireGeometryValue(
        createConstructionSeedsNearest(plane, q, cache),
      );
      const fresh: [number, number] = requireGeometryValue(
        createConstructionSeedsNearest({ ...plane, jet }, q),
      );
      assert.deepEqual(cached, fresh);
    }
    assert.equal(jetCalls, 17 * 32);

    let failureCalls: number = 0;
    const failure: ReturnType<IAutoMovieSolidSurface["jet"]> = refuseGeometry(
      "surface",
      "The chart cannot be sampled.",
      { path: "$input.chart" },
    );
    const broken: IAutoMovieSolidSurface = {
      name: "refused",
      orientation: 1,
      jet: (): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        failureCalls += 1;
        return failure;
      },
    };
    assert.strictEqual(
      createConstructionSeedsNearest(broken, [0, 0, 0], cache),
      failure,
    );
    assert.strictEqual(
      createConstructionSeedsNearest(broken, [1, 2, 3], cache),
      failure,
    );
    assert.equal(failureCalls, 17 * 32);
  });
});
