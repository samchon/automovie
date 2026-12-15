import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { prepareHumanLipCompression } from "./prepareHumanLipCompression";
import { smoothstep5 } from "./smoothstep5";

describe("prepareHumanLipCompression", (): void => {
  test("closure-prepare guard: skips mouth.vestibule reads after prepare, bypasses out-of-window points with 0 position reads, caches per-vertex rest depth once, and matches exact analytic relief", (): void => {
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

    // Independent analytic expectation helper.
    const expectedRelief: (
      restX: number,
      restZ: number,
      x: number,
      y: number,
      z: number,
    ) => number = (
      restX: number,
      restZ: number,
      x: number,
      y: number,
      z: number,
    ): number => {
      const env = (zm: number): number => {
        const q: number = Math.min(1, Math.abs(1000 * zm) / baseMouth.vestibule.width);
        return (baseMouth.vestibule.x - baseMouth.vestibule.sweep * q * q) / 1000 - margin;
      };
      const gap: number = restX - env(restZ);
      const retreat: number = gap - (x - env(z));
      if (gap <= 0 || retreat <= 0) return 0;
      const w: number =
        smoothstep5((y - start) / margin) *
        smoothstep5((ceiling - y) / margin) *
        smoothstep5((width - Math.abs(z)) / margin);
      return w * retreat * (1 - gap / Math.hypot(gap, retreat));
    };

    // First hit on vertex 0 reads its rest x and z once (2 reads), matching analytic formula.
    const r0a: number = compression(0, restX0 - 0.004, restY0, 0);
    const exp0a: number = expectedRelief(restX0, 0, restX0 - 0.004, restY0, 0);
    assert.ok(r0a > 0 && Math.abs(r0a - exp0a) <= 1e-12);
    assert.equal(posReads, 2);

    // Distinct vertex 1 triggers its own single lazy rest read (cumulative 4 reads).
    const r1a: number = compression(1, restX1 - 0.005, restY0, restZ1);
    const exp1a: number = expectedRelief(restX1, restZ1, restX1 - 0.005, restY0, restZ1);
    assert.ok(r1a > 0 && Math.abs(r1a - exp1a) <= 1e-12);
    assert.equal(posReads, 4);

    // Interleaved repeated calls across vertex 0 and vertex 1 (including forward-moved
    // zero-retreat control) must incur zero additional mouth.vestibule or position reads.
    assert.equal(compression(0, restX0 + 0.002, restY0, 0), 0);
    for (let k: number = 1; k <= 10; ++k) {
      const x0: number = restX0 - 0.002 - k * 0.0001;
      const x1: number = restX1 - 0.002 - k * 0.0001;
      assert.ok(Math.abs(compression(1, x1, restY0, restZ1) - expectedRelief(restX1, restZ1, x1, restY0, restZ1)) <= 1e-12);
      assert.ok(Math.abs(compression(0, x0, restY0, 0) - expectedRelief(restX0, 0, x0, restY0, 0)) <= 1e-12);
    }
    assert.equal(vestibuleReads, vestibuleAfterPrepare);
    assert.equal(posReads, 4);
  });
});
