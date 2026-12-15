import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { prepareHumanLipContact } from "./prepareHumanLipContact";

describe("prepareHumanLipContact", (): void => {
  test("closure-prepare guard: returned lipContact(z) reads zero positions or sides after preparation", (): void => {
    const { mouth }: ReturnType<typeof createHumanSkinTubeFace> =
      createHumanSkinTubeFace();
    // Four upper (+1) and four lower (-1) rim vertices in metres spanning z in [-20, 20] mm.
    const rawPositions: number[] = [
      0.09, 1.512, -0.02,
      0.09, 1.514, -0.005,
      0.09, 1.514, 0.005,
      0.09, 1.512, 0.02,
      0.09, 1.508, -0.02,
      0.09, 1.506, -0.005,
      0.09, 1.506, 0.005,
      0.09, 1.508, 0.02,
    ];
    const rawSides: Int8Array = Int8Array.of(1, 1, 1, 1, -1, -1, -1, -1);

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
        if (typeof prop === "string" && Number.isInteger(Number(prop)))
          ++sideReads;
        return Reflect.get(target, prop);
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

    // Query across clamped left/right endpoints, knots and interior samples.
    for (let i: number = -25; i <= 25; i += 2) {
      const yMm: number = lipContact(i);
      // Symmetric upper/lower rims always bisect to 1510 mm.
      assert.ok(
        Math.abs(yMm - 1510) <= 1e-12,
        `z=${i} mm expected 1510 mm, got ${yMm}`,
      );
    }
    assert.equal(posReads, posReadsAfterPrepare);
    assert.equal(sideReads, sideReadsAfterPrepare);
  });
});
