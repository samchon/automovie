import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitLooseSurface } from "./fitLooseSurface";

test("a fit prepares the inverse turn on the first speed and shares it with point speeds", () => {
  // Four corners about the origin, rotating at one radian per second about z.
  const places = Float64Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0);
  const speeds = Float64Array.of(1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 0);
  for (const pointFirst of [false, true]) {
    const fit = fitLooseSurface(places, places);
    assert.ok(fit);
    // The fit's rotation is an input to both the inverse and the final
    // world-space turn. Only the former needs one extra read of w.
    const { w } = fit.rotation;
    let reads = 0;
    Object.defineProperty(fit.rotation, "w", { get(): number { ++reads; return w; } });
    const point = fit.point(0);
    assert.equal(reads, 0);
    for (const [index, single] of [pointFirst, !pointFirst, pointFirst].entries()) {
      const before: number = reads;
      const spin: IAutoMovieVector3 = single ? point(0) : fit.speed(speeds);
      // Unit x speed of the lower left corner contributes 1 of the 8
      // equal terms in the spin. All coordinates and ratios are dyadic.
      assert.equal(spin.z, single ? 0.125 : 1);
      // Precomputed 3x3 rotation matrix reads rotation.w once on first use and 0 times thereafter.
      assert.equal(reads - before, index === 0 ? 1 : 0);
    }
  }
});
