import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { prepareHumanLipCompression } from "./prepareHumanLipCompression";

describe("prepareHumanLipCompression", (): void => {
  test("closure-prepare guard: skips mouth.vestibule reads after prepare, bypasses out-of-window points with 0 position reads, caches per-vertex rest depth once, and obeys physical relief bounds", (): void => {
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
    const margin: number = HUMAN_MOUTH_PRIOR_MUCOSA / 1000;
    const start: number = baseMouth.edge[1] / 1000 - margin;
    const ceiling: number = (baseMouth.vestibule.y + baseMouth.vestibule.up) / 1000;
    const width: number = baseMouth.vestibule.width / 1000;
    const restX0: number = baseMouth.vestibule.x / 1000 + 0.008;
    const restY0: number = (baseMouth.edge[1] + 2) / 1000;
    const restX1: number = baseMouth.vestibule.x / 1000 + 0.010;
    const restZ1: number = 0.005;
    const rawPositions: number[] = [
      restX0, restY0, 0,
      restX1, restY0, restZ1,
    ];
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

    // Bypass control: out-of-window y or z must return 0 with zero position reads.
    assert.equal(compression(0, restX0 - 0.004, start - 0.01, 0), 0);
    assert.equal(compression(0, restX0 - 0.004, ceiling + 0.01, 0), 0);
    assert.equal(compression(0, restX0 - 0.004, restY0, width + 0.01), 0);
    assert.equal(posReads, 0);
    assert.equal(vestibuleReads, vestibuleAfterPrepare);

    // First hit on vertex 0 reads its rest x and z once (2 reads), returning
    // strictly positive relief bounded by the 4 mm retreat.
    const r0a: number = compression(0, restX0 - 0.004, restY0, 0);
    assert.ok(r0a > 0 && r0a < 0.004, `expected relief in (0, 0.004), got ${r0a}`);
    assert.equal(posReads, 2);

    // Distinct vertex 1 triggers its own single lazy rest read (cumulative 4 reads)
    // and obeys bilateral lateral symmetry when evaluated at -restZ1.
    const r1a: number = compression(1, restX1 - 0.005, restY0, restZ1);
    assert.ok(r1a > 0 && r1a < 0.005, `expected relief in (0, 0.005), got ${r1a}`);
    assert.equal(posReads, 4);
    assert.equal(compression(1, restX1 - 0.005, restY0, -restZ1), r1a);

    // Interleaved repeated calls across vertex 0 and vertex 1 (including forward-moved
    // zero-retreat control) must incur zero additional mouth.vestibule or position reads,
    // repeat cached evaluations identically, and increase monotonically with retreat.
    assert.equal(compression(0, restX0 + 0.002, restY0, 0), 0);
    let prev0: number = 0;
    let prev1: number = 0;
    for (let k: number = 1; k <= 10; ++k) {
      const retreat: number = 0.002 + k * 0.0005;
      const v1: number = compression(1, restX1 - retreat, restY0, restZ1);
      const v0: number = compression(0, restX0 - retreat, restY0, 0);
      assert.ok(v0 > prev0 && v0 < retreat, `v0 non-monotone at k=${k}: ${v0} vs ${prev0}`);
      assert.ok(v1 > prev1 && v1 < retreat, `v1 non-monotone at k=${k}: ${v1} vs ${prev1}`);
      prev0 = v0;
      prev1 = v1;
    }
    assert.equal(compression(0, restX0 - 0.004, restY0, 0), r0a);
    assert.equal(compression(1, restX1 - 0.005, restY0, restZ1), r1a);
    assert.equal(vestibuleReads, vestibuleAfterPrepare);
    assert.equal(posReads, 4);
  });
});
