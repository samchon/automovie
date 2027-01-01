import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHeightRule } from "@automovie/interface";

import { AutoMovieGeometrySpace } from "../../space/AutoMovieGeometrySpace";
import { AutoMovieGeometryWorld } from "../../space/AutoMovieGeometryWorld";
import { prepareGroundRule } from "./prepareGroundRule";

describe("prepareGroundRule", () => {
  test("opposed grades preserve the base and product residual through both readers", () => {
    for (const [slope, x, z, expected] of [
      [1, 1e16, -1e16, 1],
      [2, Number.MAX_VALUE, -Number.MAX_VALUE, 1],
      [1 + Number.EPSILON, 1 / Number.EPSILON + 1, -(1 / Number.EPSILON + 2), 1 + Number.EPSILON],
    ] as const) {
      const rule: IAutoMovieHeightRule.IPlane = {
        kind: "plane", originHeight: 1, slopeX: slope, slopeZ: slope === 2 ? 2 : 1,
      };
      const ground = prepareGroundRule(rule);
      const surface = {
        id: "plane", height: rule, walkable: true,
        polygon: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 0, z: 1 }],
      };
      const world = AutoMovieGeometryWorld.prepareSurfaceHeight(surface);
      const space = AutoMovieGeometrySpace.prepareSurfaceHeightAt(surface);
      assert.equal(world({ x, z }), expected);
      assert.equal(space(x, z), expected);
      assert.equal(ground.sample(x, z).height, expected);
      assert.equal(ground.height(x, z), expected);
    }
  });

  test("height reads only the lattice support of each query and treats absent values as zero", () => {
    for (const n of [16, 32]) {
      let reads: number = 0;
      const samples = new Proxy(Array.from({ length: n * n - 1 }, (_, i) => i + 1), {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const rule: IAutoMovieHeightRule.IHeightfield = {
        kind: "heightfield", columns: n, rows: n, originX: 0, originZ: 0, spacingX: 1, spacingZ: 1,
        samples,
      };
      const height = AutoMovieGeometrySpace.prepareSurfaceHeightAt({ height: rule });
      const sample = prepareGroundRule(rule).sample;
      assert.equal(reads, 0);
      for (let i: number = 0; i < n; ++i) {
        assert.equal(height(n, n), 0);
        assert.equal(height(0.5, 0), 1.5);
        assert.equal(height(0, 0.5), 1 + n / 2);
        assert.equal(height(0.5, 0.5), 1.5 + n / 2);
      }
      assert.equal(reads, 9 * n);
      reads = 0;
      for (let i: number = 0; i < n; ++i) {
        assert.equal(sample(n, n).height, 0);
        assert.equal(sample(0.5, 0).height, 1.5);
        assert.equal(sample(0, 0.5).height, 1 + n / 2);
        assert.equal(sample(0.5, 0.5).height, 1.5 + n / 2);
      }
      assert.ok(reads > 9 * n);
    }
  });

  test("reads fixed plane inputs once and samples height and normal in any order", () => {
    const reads = { originHeight: 0, slopeX: 0, slopeZ: 0 };
    const plane: IAutoMovieHeightRule.IPlane = {
      kind: "plane",
      get originHeight(): number {
        ++reads.originHeight;
        return 3;
      },
      get slopeX(): number {
        ++reads.slopeX;
        return 2;
      },
      get slopeZ(): number {
        ++reads.slopeZ;
        return -2;
      },
    };
    const { height, sample } = prepareGroundRule(plane);
    const preparedReads = { originHeight: 1, slopeX: 1, slopeZ: 1 };
    assert.deepEqual(reads, preparedReads);

    // The plane is y = 3 + 2x - 2z. Its upward normal is (-2, 1, 2) / 3.
    const queries: readonly (readonly [number, number, number])[] = [
      [4, 1, 9],
      [-1, 2, -3],
      [0, 0, 3],
      [4, 1, 9],
    ];
    for (const [x, z, expected] of queries) {
      assert.equal(height(x, z), expected);
      const result = sample(x, z);
      assert.equal(result.height, expected);
      assert.ok(result.normal);
      assert.ok(Math.abs(result.normal.x + 2 / 3) <= 1e-12);
      assert.ok(Math.abs(result.normal.y - 1 / 3) <= 1e-12);
      assert.ok(Math.abs(result.normal.z - 2 / 3) <= 1e-12);
    }
    assert.deepEqual(reads, preparedReads);
  });
});

test("constant readers acquire one independent snapshot on first demand", () => {
  let reads = 0;
  let value = 1;
  const prepare = () => prepareGroundRule({ kind: "constant", get value() { ++reads; return value; } });
  const held = prepare();
  assert.equal(reads, 0);
  assert.equal(held.height(0, 1), 1);
  value = 2;
  assert.deepEqual(held.sample(3, 4), { height: 1, normal: { x: 0, y: 1, z: 0 } });
  assert.equal(reads, 1);
  assert.equal(prepare().sample(3, 4).height, 2);
  value = 1;
  assert.equal(prepare().height(3, 4), 1);
  assert.equal(reads, 3);
});
