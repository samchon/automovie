import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { prepareHumanLipContact } from "./prepareHumanLipContact";

describe("prepareHumanLipContact", (): void => {
  test("closure-prepare guard: returned lipContact(z) reads zero positions or sides, matches non-constant piecewise bisection in shuffled order, and isolates caller mutations", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> =
      createHumanSkinTubeFace();
    // Intentionally unsorted, non-constant sloped upper (+1) and lower (-1) rims
    // in metres so a constant return value cannot pass.
    // Upper knots (z mm -> y mm): (-20 -> 1512), (0 -> 1520), (20 -> 1516)
    // Lower knots (z mm -> y mm): (-20 -> 1504), (0 -> 1506), (20 -> 1512)
    // Exact bisection y(z) = 0.5 * (yUpper(z) + yLower(z)):
    //   z <= -20: 1508
    //   -20 <= z <= 0: 1508 + 5 * (z + 20) / 20  (reaches 1513 at z = 0)
    //   0 <= z <= 20:  1513 + 1 * z / 20          (reaches 1514 at z = 20)
    //   z >= 20:  1514
    const rawPositions: number[] = [
      0.09, 1.520, 0.000,
      0.09, 1.516, 0.020,
      0.09, 1.512, -0.020,
      0.09, 1.512, 0.020,
      0.09, 1.504, -0.020,
      0.09, 1.506, 0.000,
    ];
    const rawSides: Int8Array = Int8Array.of(1, 1, 1, -1, -1, -1);

    let posReads: number = 0;
    let sideReads: number = 0;
    const trackedPositions: ArrayLike<number> = new Proxy(rawPositions, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && Number.isInteger(Number(prop)))
          ++posReads;
        return Reflect.get(target, prop);
      },
    });
    const trackedSides: Int8Array = new Proxy(rawSides, {
      get(target: Int8Array, prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++sideReads;
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function"
          ? (value as (...args: unknown[]) => unknown).bind(target)
          : value;
      },
    });

    const lipContact: (z: number) => number = prepareHumanLipContact(
      trackedPositions,
      trackedSides,
      mouth,
    );
    const posReadsAfterPrepare: number = posReads;
    const sideReadsAfterPrepare: number = sideReads;
    assert.ok(posReadsAfterPrepare > 0);
    assert.ok(sideReadsAfterPrepare > 0);

    // Mutate caller inputs after preparation to verify snapshot isolation.
    rawPositions.fill(0);
    rawSides.fill(0);

    const expectedAt: (z: number) => number = (z: number): number => {
      if (z <= -20) return 1508;
      if (z >= 20) return 1514;
      if (z <= 0) return 1508 + 5 * ((z + 20) / 20);
      return 1513 + (z / 20);
    };

    // Query in shuffled and reversed order across clamped endpoints, knots, and interiors.
    const samples: readonly number[] = [25, -25, 10, -10, 0, -20, 20, -4, 15, -15, 0, 25];
    for (const z of samples) {
      const actual: number = lipContact(z);
      const expected: number = expectedAt(z);
      assert.ok(
        Math.abs(actual - expected) <= 1e-12,
        `z=${z} mm expected ${expected} mm, got ${actual}`,
      );
    }
    assert.equal(posReads, posReadsAfterPrepare);
    assert.equal(sideReads, sideReadsAfterPrepare);
  });
});
