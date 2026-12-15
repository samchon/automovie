import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { prepareHumanLipCompression } from "./prepareHumanLipCompression";

describe("prepareHumanLipCompression", (): void => {
  test("closure-prepare guard: repeated relief queries skip mouth.vestibule reads and cache per-vertex rest depth once", (): void => {
    const baseMouth: IAutoMovieHumanOralAnatomy =
      createHumanSkinTubeFace().mouth;
    let vestibuleReads: number = 0;
    const trackedMouth: IAutoMovieHumanOralAnatomy = {
      ...baseMouth,
      get vestibule(): IAutoMovieHumanOralAnatomy["vestibule"] {
        ++vestibuleReads;
        return baseMouth.vestibule;
      },
    };
    const restX: number = baseMouth.vestibule.x / 1000 + 0.008;
    const restY: number = (baseMouth.edge[1] + 2) / 1000;
    const rawPositions: number[] = [restX, restY, 0];
    let posReads: number = 0;
    const trackedPositions: ArrayLike<number> = new Proxy(rawPositions, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && Number.isInteger(Number(prop)))
          ++posReads;
        return Reflect.get(target, prop);
      },
    });

    const compression: (vertex: number, x: number, y: number, z: number) => number =
      prepareHumanLipCompression(trackedMouth, trackedPositions);
    const vestibuleAfterPrepare: number = vestibuleReads;
    assert.ok(vestibuleAfterPrepare > 0);
    assert.equal(posReads, 0);

    // First call on vertex 0 reads rest x and z once to cache its rest depth.
    const r1: number = compression(0, restX - 0.004, restY, 0);
    assert.ok(r1 > 0);
    const posReadsAfterFirst: number = posReads;
    assert.equal(posReadsAfterFirst, 2);
    assert.equal(vestibuleReads, vestibuleAfterPrepare);

    // Repeated calls on the same vertex must neither re-read mouth.vestibule nor positions.
    for (let k: number = 1; k <= 20; ++k) {
      const rk: number = compression(0, restX - 0.002 - k * 0.0001, restY, 0);
      assert.ok(rk > 0);
    }
    assert.equal(vestibuleReads, vestibuleAfterPrepare);
    assert.equal(posReads, posReadsAfterFirst);
  });
});
