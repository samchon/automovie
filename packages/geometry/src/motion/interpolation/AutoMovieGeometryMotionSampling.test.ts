import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMotionSampling } from "./AutoMovieGeometryMotionSampling";

test("holds Flash and Hogan's normalized quintic at both ends", () => {
  const { share, rate, profile } = AutoMovieGeometryMotionSampling.prepareMinimumJerk();
  const rounding: number = 1e-12;
  for (const t of [-1, 0, 0.25, 0.5, 0.75, 1, 2]) {
    const u: number = Math.max(0, Math.min(1, t));
    assert.ok(nclose(share(t), u ** 3 * (10 - 15 * u + 6 * u * u), rounding));
    assert.ok(nclose(rate(t), 30 * u * u * (1 - u) ** 2, rounding));
    assert.equal(profile(t).s, share(t));
    assert.equal(profile(t).ds, rate(t));
  }
});
