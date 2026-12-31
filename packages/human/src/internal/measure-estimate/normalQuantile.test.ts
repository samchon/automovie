import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { normalQuantile } from "./normalQuantile";

/** The share of a normal population below `z`, by Simpson's rule from the mean. */
function shareBelow(z: number): number {
  const steps: number = 2000;
  const h: number = z / steps;
  let sum: number = 0;
  for (let i: number = 0; i <= steps; ++i)
    sum += (i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2) * AutoMovieGeometryMath.exp(-(i * h) * (i * h) / 2);
  return 0.5 + sum * h / 3 / Math.sqrt(2 * Math.PI);
}

test("the quantile of a share is the place below which that share of a normal population lies", (): void => {
  for (let p: number = 0.001; p < 1; p += 0.001) {
    const z: number = normalQuantile(p);
    const density: number = AutoMovieGeometryMath.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
    // One part in ten million of the place, read as a share through the density there.
    assert.ok(nclose(shareBelow(z), p, 2e-7 * Math.max(1, Math.abs(z)) * density), `share ${p} at ${z}`);
    assert.ok(nclose(normalQuantile(1 - p), -z, 1e-9), `the other side of ${p}`);
  }
  assert.equal(normalQuantile(0.5), 0);
});

test("the quantile of a share far in the tail is as exact as one near the mean", (): void => {
  // 32 steps from the mean, the search that stood here, end before the last three.
  for (const [p, z] of [[1e-3, -3.0902323], [1e-9, -5.9978070], [1e-20, -9.2623401], [1e-100, -21.2734536], [1e-300, -37.0470965]] as const)
    assert.ok(nclose(normalQuantile(p) / z, 1, 3e-7), `${p} at ${normalQuantile(p)}`);
});
